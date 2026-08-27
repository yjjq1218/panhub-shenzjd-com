import { describe, it, expect } from "vitest";
import { parseKnabenHits, KnabenPlugin } from "../../server/core/plugins/knaben";

// 取自 Knaben v1 文档的精简 hits[]（含 magnetUrl / 仅 hash / 两者皆空）
const SAMPLE = {
  total: { relation: "eq", value: 3 },
  hits: [
    {
      id: "hit-1",
      title: "Ubuntu 24.04 LTS",
      magnetUrl:
        "magnet:?xt=urn:btih:AAA111AAA111AAA111AAA111AAA111AAA111AAAA&dn=Ubuntu",
      hash: "AAA111AAA111AAA111AAA111AAA111AAA111AAAA",
      seeders: 12,
      tracker: "The Pirate Bay",
      date: "2024-11-04T17:55:15",
    },
    {
      id: "hit-2",
      title: "Some Show S01E01",
      magnetUrl: null,
      hash: "BBB222BBB222BBB222BBB222BBB222BBB222BBBB",
      seeders: 4,
      tracker: "1337x",
      date: "2018-08-11T00:00:00+02:00",
    },
    {
      id: "hit-3",
      title: "No magnet or hash",
      magnetUrl: null,
      hash: null,
      seeders: 0,
      tracker: "unknown",
    },
  ],
};

describe("knaben parser", () => {
  it("提取 magnetUrl / 由 hash 补全磁力，跳过无链接项", () => {
    const r = parseKnabenHits(SAMPLE, "ubuntu");
    expect(r.length).toBe(2);
    expect(r[0].links[0].type).toBe("magnet");
    expect(r[0].links[0].url).toContain("btih:AAA111");
    expect(r[0].title).toContain("Ubuntu 24.04 LTS");
    expect(r[0].content).toContain("Seeders: 12");
    expect(r[1].links[0].type).toBe("magnet");
    expect(r[1].links[0].url).toBe(
      "magnet:?xt=urn:btih:BBB222BBB222BBB222BBB222BBB222BBB222BBBB"
    );
    expect(r[1].title).toContain("Some Show S01E01");
  });

  it("非 JSON / 畸形 payload 当作空结果", () => {
    expect(parseKnabenHits(null)).toEqual([]);
    expect(parseKnabenHits("not-json")).toEqual([]);
    expect(parseKnabenHits({ hits: "nope" })).toEqual([]);
    expect(parseKnabenHits("<html>Just a moment</html>")).toEqual([]);
    expect(parseKnabenHits({ total: { value: 0 } })).toEqual([]);
  });

  it("字符串 JSON 也能解析", () => {
    const r = parseKnabenHits(JSON.stringify(SAMPLE), "ubuntu");
    expect(r.length).toBe(2);
    expect(r[0].links[0].type).toBe("magnet");
  });

  it("插件构造正常", () => {
    const p = new KnabenPlugin();
    expect(p.name()).toBe("knaben");
    expect(p.priority()).toBe(3);
  });
});
