import type { loadBlogSections } from "@/lib/blog-server";
import Link from "next/link";
import Image from "next/image";
import fallback from "@/assets/blog.jpg";

export type BlogSections = Awaited<ReturnType<typeof loadBlogSections>>;

export default function CategorySections({ sections }: { sections: BlogSections }) {
  return <div className="space-y-12">
    {sections.map(({ topic, posts }) => <section key={topic._id}>
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="text-2xl font-bold">{topic.name}</h3>
        <Link className="text-blue-600 underline dark:text-blue-400" href={`/blog/category/${encodeURIComponent(topic.slug)}`}>
          View all {topic.name} articles
        </Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {posts.map(post => <article key={post._id} className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-700">
          <Link href={`/blog/${encodeURIComponent(post.slug)}`} className="block h-full hover:text-blue-600">
            <div className="relative aspect-video">
              <Image alt="" src={post.image || fallback} fill sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw" className="object-cover" />
            </div>
            <div className="p-5">
              <h4 className="text-lg font-semibold">{post.title}</h4>
              {post.excerpt && <p className="mt-2 line-clamp-2 text-sm text-slate-600 dark:text-slate-400">{post.excerpt}</p>}
            </div>
          </Link>
        </article>)}
      </div>
    </section>)}
  </div>;
}
