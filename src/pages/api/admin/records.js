import { getServerSession } from "next-auth/next";
import { authOptions } from "../auth/[...nextauth]";
import { createRepository } from "@/lib/repository.cjs";
import { listQuery, PAGE_SIZE } from "@/lib/list-page";

const lists = new Map([
  ["blogs", ["Blog", "date", "topic"]],
  ["topics", ["Topic", "name", "parent"]],
  ["keywords", ["Keyword", "name", "slug"]],
  ["jobs", ["Job", "post_date", "location"]],
  ["projects", ["Project", "post_date", "type"]],
  ["products", ["Product", "name", "type"]],
  ["reviews", ["Review", "createdAt", "star"]],
]);

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") return res.status(405).end();
  if (!(await getServerSession(req, res, authOptions))) return res.status(401).json({ message: "Administrator sign-in required" });
  const config = lists.get(req.query.entity);
  if (!config) return res.status(404).json({ message: "Unknown list" });
  const [entity, sortBy, field] = config;
  const { page, search, order, filter } = listQuery(req.query);
  if (field === "star" && filter && !/^[1-5]$/.test(filter)) return res.status(400).json({ message: "Choose a rating from 1 to 5" });
  const where = field && filter ? { [field]: field === "star" ? Number(filter) : filter } : {};
  try {
    const repository = createRepository(entity);
    const total = await repository.count(search, where);
    const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
    const current = Math.min(page, pages);
    const items = await repository.list(where, { search, sortBy, order, limit: PAGE_SIZE, offset: (current - 1) * PAGE_SIZE });
    return res.json({ items, page: current, pages, total });
  } catch {
    return res.status(500).json({ message: "Unable to load records" });
  }
}
