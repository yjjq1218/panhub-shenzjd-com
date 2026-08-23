import { defineEventHandler } from "h3";

/** Static sitemap for the tool homepage; it never contains user input. */
export default defineEventHandler((event) => {
  const config = useRuntimeConfig();
  const siteUrl = ((config.public?.siteUrl as string) || "").replace(/\/$/, "");
  const loc = siteUrl || "/";

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${loc}/</loc>
    <changefreq>weekly</changefreq>
  </url>
</urlset>`;

  event.node.res.setHeader("Content-Type", "application/xml; charset=utf-8");
  event.node.res.setHeader("Cache-Control", "public, max-age=3600");
  return xml;
});
