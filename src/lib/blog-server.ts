// Imported only by server-side page loaders.
import Blog from "@/models/Blog";
import Topic from "@/models/Topic";
import Keyword from "@/models/Keyword";
import { excerptFromContent } from "@/lib/seo";
import { listQuery, PAGE_SIZE } from "@/lib/list-page";

export const serializable = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
type Category = { _id: string; slug: string; name: string; parent?: string | null; short_description?: string };
const newest = { sortBy: "date", order: "desc" };

function descendants(topics: Category[], root: string) {
  const ids = new Set([root]);
  for (let size = 0; size !== ids.size;) {
    size = ids.size;
    topics.forEach(topic => { if (topic.parent && ids.has(topic.parent)) ids.add(topic._id); });
  }
  return [...ids];
}

type PostCard = { _id: string; title: string; slug: string; image?: string | null; date?: string | null; meta?: any; excerpt: string; topic: Category | null };

function postCard(row: any, topics: Category[]): PostCard {
  return {
    _id: row._id, title: row.title, slug: row.slug, image: row.image,
    date: row.date, meta: row.meta,
    excerpt: row.meta?.description || excerptFromContent(row.description),
    topic: topics.find(item => item._id === row.topic) || null,
  };
}

export async function loadBlogListing(topicSlug?: string, query: Record<string, unknown> = {}) {
  const topics: Category[] = await Topic.list({}, { sortBy: "name" });
  const category = topics.find(item => item.slug === topicSlug || item._id === topicSlug);
  const children = category ? topics.filter(item => item.parent === category._id) : [];
  const parent = topics.find(item => item._id === category?.parent) || null;
  const { search, order, filter, page } = listQuery(query);
  const child = children.find(item => item.slug === filter);
  const where = category ? { topic: descendants(topics, (child || category)._id) } : {};
  const total = topicSlug && !category ? 0 : await Blog.count(search, where);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = total ? await Blog.list(where, { ...newest, order, search, limit: PAGE_SIZE, offset: (current - 1) * PAGE_SIZE }) : [];
  return serializable({
    topics, category: category || null, children, parent, posts: rows.map((row: any) => postCard(row, topics)),
    pagination: { search, order, filter: child?.slug || "", page: current, pages, total },
  });
}

export async function loadBlogSections() {
  const topics: Category[] = await Topic.list({}, { sortBy: "name" });
  const roots = topics.filter(topic => !topic.parent);
  const candidates = await Promise.all(roots.map(async topic => ({
    topic,
    total: await Blog.count("", { topic: descendants(topics, topic._id) }),
  })));
  const featured = candidates.filter(section => section.total > 0).sort((a, b) => b.total - a.total).slice(0, 5);
  return serializable(await Promise.all(featured.map(async ({ topic }) => ({
    topic,
    posts: (await Blog.list({ topic: descendants(topics, topic._id) }, { ...newest, limit: 4 }) as any[])
      .map((row: any) => postCard(row, topics)),
  }))));
}

export async function loadBlog(slug: string) {
  const post = await Blog.get({ slug }, { populateTopic: true });
  if (!post) return null;
  const ids: string[] = post.keywords || [];
  const keywords = ids.length ? await Keyword.list({ _id: ids }) : [];
  const topics: Category[] = post.topic ? await Topic.list({}, { exclude: ["meta", "short_description"] }) : [];
  const trail: Category[] = [];
  const visited = new Set<string>();
  let topic: Category | undefined = post.topic;
  while (topic && !visited.has(topic._id)) {
    visited.add(topic._id);
    trail.unshift(topic);
    topic = topics.find(item => item._id === topic?.parent);
  }
  const related = post.topic ? await Blog.list({ topic: descendants(topics, post.topic._id) }, { ...newest, limit: 5, exclude: ["description", "meta", "keywords"] }) : [];
  return serializable({
    ...post,
    trail,
    keywords: [...new Set(ids.map(id => keywords.find((item: any) => item._id === id)?.name || (/^[a-f\d]{24}$/i.test(id) ? "" : id)).filter(Boolean))],
    related: related.filter((item: any) => item.slug !== slug).slice(0, 4),
  });
}
export async function loadTopics() { return serializable(await Topic.list()); }

export async function loadCategoryDirectory(query: Record<string, unknown>) {
  const { page, search, order, filter } = listQuery(query);
  const parents: Category[] = await Topic.list({}, { sortBy: "name", exclude: ["meta", "short_description"] });
  const parent = parents.find(topic => topic.slug === filter);
  const where = parent ? { parent: parent._id } : {};
  const total = await Topic.count(search, where);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const current = Math.min(page, pages);
  const rows = await Topic.list(where, { search, sortBy: "name", order, limit: PAGE_SIZE, offset: (current - 1) * PAGE_SIZE });
  return serializable({ rows, parents, pagination: { page: current, pages, total, search, order, filter: parent?.slug || "" } });
}
