// Imported only by server-side page loaders; database code is excluded from browser bundles.
import Blog from "@/models/Blog";
import Topic from "@/models/Topic";
import { excerptFromContent } from "@/lib/seo";
export const serializable = <T,>(value: T): T => JSON.parse(JSON.stringify(value));
export async function loadBlogListing(topicSlug?: string) {
  const topics = await Topic.list();
  const topic = topicSlug ? topics.find((item: any) => item.slug === topicSlug || item._id === topicSlug) : null;
  const rows = topicSlug && !topic ? [] : await Blog.list(topic ? { topic: topic._id } : {}, { sortBy: "date", order: "desc" });
  return serializable({ topics, posts: rows.map((row: any) => ({
    _id: row._id, title: row.title, slug: row.slug, image: row.image,
    date: row.date, meta: row.meta,
    excerpt: row.meta?.description || excerptFromContent(row.description),
    topic: topics.find((item: any) => item._id === row.topic) || null,
  })) });
}
export async function loadBlog(slug: string) {
  return serializable(await Blog.get({ slug }, { populateTopic: true }));
}
export async function loadTopics() { return serializable(await Topic.list()); }
