import { BaseAsyncPlugin } from "./manager";
import type { SearchResult, Link } from "../types/models";
import { ofetch } from "ofetch";
import { getLinkType, cleanHTML } from "./panLink";

/**
 * UIndex 磁力搜索（https://uindex.org/）。
 *
 * 单页 GET `search.php?search=QUERY&c=0`，解析结果表中的 magnet 链接。
 * Cloudflare 挑战页当作空结果，不抛错、不走 jina / 镜像、不翻页。
 * 短超时，避免 Free Worker 被慢 HTML 拖到 CPU 上限。
 */
const SEARCH_URL = "https://uindex.org/search.php?search=";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

const CF_CHALLENGE_RE =
  /Just a moment|cf-browser-verification|cf-challenge|Attention Required|Enable JavaScript and cookies to continue/i;
const MAGNET_HREF_RE = /href=["'](magnet:\?xt=urn:btih:[^"']+)["']/i;

/** Cloudflare 挑战页（无磁力链接）视为空结果。 */
export function isUindexChallengeHtml(html: string): boolean {
  if (!html) return false;
  if (MAGNET_HREF_RE.test(html)) return false;
  return CF_CHALLENGE_RE.test(html);
}

function decodeHref(raw: string): string {
  return raw
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function titleFromRow(row: string, kw?: string): string {
  const details = /<a[^>]+href=["'][^"']*details\.php[^"']*["'][^>]*>([\s\S]*?)<\/a>/i.exec(
    row
  );
  if (details) {
    const t = cleanHTML(details[1]);
    if (t) return t.slice(0, 200);
  }
  const anchors = row.match(/<a\b[^>]*>([\s\S]*?)<\/a>/gi) || [];
  for (const a of anchors) {
    if (/href=["']magnet:/i.test(a)) continue;
    const t = cleanHTML(a);
    if (!t) continue;
    const lower = t.toLowerCase();
    if (lower === "magnet" || lower === "download") continue;
    return t.slice(0, 200);
  }
  return (kw || "uindex").slice(0, 200);
}

/**
 * 解析 UIndex 搜索页 HTML 为磁力结果。
 * 独立导出以便单测（无需网络）。
 */
export function parseUindexHtml(html: string, kw?: string): SearchResult[] {
  if (!html || isUindexChallengeHtml(html)) return [];
  const out: SearchResult[] = [];
  const seen = new Set<string>();
  const rows = html.match(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi) || [];
  for (const row of rows) {
    if (/<th\b/i.test(row)) continue;
    const mag = MAGNET_HREF_RE.exec(row);
    if (!mag) continue;
    const url = decodeHref(mag[1]);
    if (seen.has(url)) continue;
    seen.add(url);
    const type = getLinkType(url); // "magnet"
    const title = titleFromRow(row, kw);
    const links: Link[] = [{ type, url, password: "" }];
    out.push({
      message_id: "",
      unique_id: `uindex-${url}`,
      channel: "",
      datetime: "",
      title,
      content: title,
      links,
    });
  }
  return out;
}

export class UindexPlugin extends BaseAsyncPlugin {
  constructor() {
    super("uindex", 3);
  }

  override async search(
    keyword: string,
    ext?: Record<string, any>
  ): Promise<SearchResult[]> {
    const requested = Number((ext as any)?.__plugin_timeout_ms) || 3500;
    // 短超时：挑战页或慢响应立刻放弃，避免 Free Worker CPU 被拖满
    const timeout = Math.min(4000, Math.max(2000, requested));
    const kw = (keyword || "").trim();
    if (!kw) return [];

    const url = `${SEARCH_URL}${encodeURIComponent(kw)}&c=0`;
    let html: string | undefined;
    try {
      html = await ofetch<string>(url, {
        headers: {
          "User-Agent": UA,
          Accept: "text/html,application/xhtml+xml,*/*",
          Referer: "https://uindex.org/",
        },
        timeout,
      });
    } catch {
      return [];
    }

    if (!html || typeof html !== "string") return [];
    return parseUindexHtml(html, kw);
  }
}
