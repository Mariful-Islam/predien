import type { NextApiRequest, NextApiResponse } from "next";
import { isIP } from "node:net";
import { getServerSession } from "next-auth/next";
import { authOptions } from "../../auth/[...nextauth]";
import { getPrisma } from "@/lib/prisma.cjs";
import { SITE_URL } from "@/lib/seo";

type Source = { url: string; domain: string; ip?: string };

function normalize(input: unknown): Source[] {
  if (!Array.isArray(input) || input.length > 5000) throw new Error("Provide up to 5,000 backlink records.");
  const unique = new Map<string, Source>();
  const siteDomain = new URL(SITE_URL).hostname.replace(/^www\./, "");
  for (const item of input) {
    if (!item || typeof item.url !== "string" || item.url.length > 2048) throw new Error("Each record requires a valid referring URL.");
    const url = new URL(item.url.trim());
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) throw new Error("Use a public HTTP or HTTPS referring URL.");
    const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
    if (hostname === siteDomain || hostname.endsWith(`.${siteDomain}`)) throw new Error("Referring URLs must come from other websites.");
    const domain = typeof item.domain === "string" && item.domain.trim()
      ? new URL(`https://${item.domain.trim().toLowerCase().replace(/\.$/, "")}`).hostname
      : hostname.replace(/^www\./, "");
    if (domain !== hostname && !hostname.endsWith(`.${domain}`)) throw new Error("The referring domain must match the URL.");
    const rawIp = typeof item.ip === "string" ? item.ip.trim() : "";
    const version = rawIp ? isIP(rawIp) : 0;
    if (rawIp && !version) throw new Error("Use a valid IPv4 or IPv6 address.");
    const ip = version === 6 ? new URL(`http://[${rawIp}]`).hostname.slice(1, -1) : rawIp;
    url.hash = "";
    const key = url.toString();
    if (ip || !unique.has(key)) unique.set(key, { url: key, domain, ...(ip ? { ip } : {}) });
  }
  return [...unique.values()];
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (!(await getServerSession(req, res, authOptions))) return res.status(401).json({ message: "Administrator sign-in required" });
  if (req.method !== "GET" && req.method !== "PUT") return res.status(405).end();
  const { slug } = req.query;
  if (typeof slug !== "string") return res.status(400).end();
  let sources: Source[] = [];
  if (req.method === "PUT") {
    try { sources = normalize(req.body?.sources); }
    catch (error) { return res.status(400).json({ message: (error as Error).message }); }
  }
  try {
    const prisma = getPrisma();
    const rows: { backlinkSources: Source[] }[] = req.method === "GET"
      ? await prisma.$queryRaw`SELECT "backlinkSources" FROM blogs WHERE slug = ${slug} ORDER BY "_id" LIMIT 1`
      : await prisma.$queryRaw`UPDATE blogs SET "backlinkSources" = ${JSON.stringify(sources)}::jsonb
          WHERE "_id" = (SELECT "_id" FROM blogs WHERE slug = ${slug} ORDER BY "_id" LIMIT 1)
          RETURNING "backlinkSources"`;
    if (!rows.length) return res.status(404).json({ message: "Article not found" });
    const records = rows[0].backlinkSources;
    return res.json({
      sources: records,
      backlinks: records.length,
      domains: new Set(records.map(source => source.domain)).size,
      ips: new Set(records.flatMap(source => source.ip ? [source.ip] : [])).size,
    });
  } catch {
    return res.status(500).json({ message: "Unable to load or save the backlink report" });
  }
}
