import { BaseAsyncPlugin } from "./manager";
import type { SearchResult, Link } from "../types/models";
import { ofetch } from "ofetch";
import { getLinkType } from "./panLink";

/**
 * Knaben 磁力搜索（https://knaben.org/api/）。
 *
 * 单次 POST `https://api.knaben.org/v1`，解析 hits[].magnetUrl。
 * 非 JSON / 网络错误当作空结果，不抛错、不走 jina、不重试其他主机。
 * 短超时，避免 Free Worker CPU 被拖满。
 */
const API_URL = "https://api.knaben.org/v1";
const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36";

export type KnabenHit = {
  magnetUrl?: string | null;
  hash?: string | null;
  seeders?: number | null;
  title?: string | null;
  tracker?: string | null;
  date?: string | null;
  id?: string | null;
};

export type KnabenResponse = {
  hits?: KnabenHit[] | null;
};

function magnetFromHit(hit: KnabenHit | null | undefined): string {
  const raw = typeof hit?.magnetUrl === "string" ? hit.magnetUrl.trim() : "";
  if (raw.toLowerCase().startsWith("magnet:")) return raw;
  const hash = typeof hit?.hash === "string" ? hit.hash.trim() : "";
  if (/^[a-fA-F0-9]{32,64}$/.test(hash)) {
    return `magnet:?xt=urn:btih:${hash}`;
  }
  return "";
}

function toISO(s?: string | null): string {
  if (!s) return "";
  const t = Date.parse(s);
  return Number.isFinite(t) ? new Date(t).toISOString() : "";
}

/**
 * 解析 Knaben hits[] 为磁力结果。
 * 独立导出以便单测（无需网络）。非对象 / 非数组一律空结果。
 */
export function parseKnabenHits(payload: unknown, kw?: string): SearchResult[] {
  if (payload == null) return [];
  let data: unknown = payload;
  if (typeof payload === "string") {
    try {
      data = JSON.parse(payload);
    } catch {
      return [];
    }
  }
  if (!data || typeof data !== "object") return [];
  const hits = (data as KnabenResponse).hits;
  if (!Array.isArray(hits)) return [];

  const out: SearchResult[] = [];
  const seen = new Set<string>();
  for (const hit of hits) {
    if (!hit || typeof hit !== "object") continue;
    const url = magnetFromHit(hit);
    if (!url) continue;
    if (seen.has(url)) continue;
    seen.add(url);
    const type = getLinkType(url); // "magnet"
    const title = String(hit.title || kw || "knaben").trim().slice(0, 200) || "knaben";
    const parts = [
      typeof hit.seeders === "number" ? `Seeders: ${hit.seeders}` : "",
      hit.tracker ? String(hit.tracker) : "",
    ].filter(Boolean);
    const links: Link[] = [{ type, url, password: "" }];
    out.push({
      message_id: "",
      unique_id: `knaben-${hit.id || hit.hash || url}`,
      channel: "",
      datetime: toISO(hit.date),
      title,
      content: parts.join(" | ") || title,
      links,
    });
  }
  return out;
}

export class KnabenPlugin extends BaseAsyncPlugin {
  constructor() {
    super("knaben", 3);
  }

  override async search(
    keyword: string,
    ext?: Record<string, any>
  ): Promise<SearchResult[]> {
    const requested = Number((ext as any)?.__plugin_timeout_ms) || 3500;
    const timeout = Math.min(4000, Math.max(2000, requested));
    const kw = (keyword || "").trim();
    if (!kw) return [];

    let payload: unknown;
    try {
      payload = await ofetch<unknown>(API_URL, {
        method: "POST",
        headers: {
          "User-Agent": UA,
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: {
          search_type: "100%",
          search_field: "title",
          query: kw,
          order_by: "seeders",
          order_direction: "desc",
          size: 50,
        },
        timeout,
      });
    } catch {
      return [];
    }

    return parseKnabenHits(payload, kw);
  }
}
