import { describe, it, expect } from "vitest";
import {
  parseUindexHtml,
  isUindexChallengeHtml,
  UindexPlugin,
} from "../../server/core/plugins/uindex";

// 取自 UIndex 搜索表结构的精简 fixture（details.php 标题 + 同行 magnet）
const UINDEX_HTML = `
<table class="sr-table">
<tr><th>Category</th><th>Name</th><th>Size</th><th>S</th><th>L</th></tr>
<tr>
  <td>Movies</td>
  <td>
    <a href="magnet:?xt=urn:btih:AAA111&amp;dn=Ubuntu"><i class="fa fa-magnet"></i></a>
    <a href="/details.php?id=1">Ubuntu 24.04 LTS</a>
    <div class="sub">2 days ago</div>
  </td>
  <td style="white-space:nowrap">4.7 GB</td>
  <td><span class="g">12</span></td>
  <td><span class="b">3</span></td>
</tr>
<tr>
  <td>TV</td>
  <td>
    <a href="magnet:?xt=urn:btih:BBB222">Download</a>
    <a href="/details.php?id=2">Some Show S01E01</a>
  </td>
  <td>1.2 GB</td>
  <td><span class="g">4</span></td>
  <td><span class="b">1</span></td>
</tr>
<tr>
  <td>Other</td>
  <td><a href="/details.php?id=3">No magnet row</a></td>
  <td>1 MB</td>
</tr>
</table>
`;

const CF_CHALLENGE_HTML = `
<!DOCTYPE html><html lang="en-US"><head><title>Just a moment...</title>
<meta name="robots" content="noindex,nofollow">
<div id="challenge-error-text">Enable JavaScript and cookies to continue</div>
</html>
`;

describe("uindex parser", () => {
  it("提取磁力链接 + 标题，跳过表头和无 magnet 行", () => {
    const r = parseUindexHtml(UINDEX_HTML, "ubuntu");
    expect(r.length).toBe(2);
    expect(r[0].links[0].type).toBe("magnet");
    expect(r[0].links[0].url).toContain("btih:AAA111");
    expect(r[0].links[0].url).not.toContain("&amp;");
    expect(r[0].title).toContain("Ubuntu 24.04 LTS");
    expect(r[1].links[0].url).toContain("btih:BBB222");
    expect(r[1].title).toContain("Some Show S01E01");
  });

  it("Cloudflare 挑战页当作空结果", () => {
    expect(isUindexChallengeHtml(CF_CHALLENGE_HTML)).toBe(true);
    expect(parseUindexHtml(CF_CHALLENGE_HTML, "ubuntu")).toEqual([]);
  });

  it("空 HTML / 非挑战无 magnet 返回空", () => {
    expect(parseUindexHtml("", "x")).toEqual([]);
    expect(parseUindexHtml("<html><body>no results</body></html>", "x")).toEqual(
      []
    );
  });

  it("插件构造正常", () => {
    const p = new UindexPlugin();
    expect(p.name()).toBe("uindex");
    expect(p.priority()).toBe(3);
  });
});
