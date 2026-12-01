import { SITE_URL } from "@/lib/seo";
import type { NextApiRequest, NextApiResponse } from "next";

export default function handler(_req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=3600");
  res.status(200).send(`User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/
Disallow: /blog/create
Disallow: /job/create
Disallow: /job/apply
Sitemap: ${SITE_URL}/sitemap.xml
`);
}
