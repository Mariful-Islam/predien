import { ListingControls, ListingPagination, type ListingState } from "@/components/Blog/ListingControls";
import CategorySections, { type BlogSections } from "@/components/Blog/CategorySections";
import { loadBlogSections, loadBlogListing } from "@/lib/blog-server";
import { SITE_URL, jsonLd } from "@/lib/seo";
import React, { useMemo } from "react";
import { motion } from "framer-motion";
import Image, { StaticImageData } from "next/image";
import Link from "next/link";
import Head from "next/head";
import moment from "moment";
import type { GetServerSidePropsContext } from "next";

import { HiArrowLongDown } from "react-icons/hi2";
import { SlCalender } from "react-icons/sl";

import Header from "@/components/Header";
import Footer from "@/components/Footer";

import blogHero from "@/assets/blog.jpg";
import AnchorHeadingPage from "@/components/global/AnchorHeadingPage";
import HeadingPage from "@/components/global/HeadingPage";
import SubHeadingPage from "@/components/global/SubHeadingPage";
import { useTopicContext } from "@/context/TopicContext";
import { Button } from "@headlessui/react";

type BlogItem = {
  _id?: string;
  id?: string;
  title: string;
  slug: string;
  image?: string;
  excerpt?: string;
  datetime?: string;
  date?: string;
  createdAt?: string;
  topic?: {
    _id?: string;
    id?: string;
    name?: string;
    slug?: string;
  };
  meta?: {
    title?: string;
    description?: string;
  };
};

type TopicItem = {
  _id?: string;
  id?: string;
  name: string;
  slug?: string;
};

type BlogPageProps = {
  data: BlogItem[];
  sections: BlogSections;
  pagination?: ListingState;
  topicsData: TopicItem[];
  canonicalUrl: string;
  unavailable?: boolean;
};

const SITE_NAME = "Predien";
const PAGE_TITLE = "Predien | Engineering Journal";
const PAGE_DESCRIPTION =
  "Explore Predien engineering articles, software architecture insights, scalable automation guides, and minimalist digital product thinking.";

function getHeaderValue(value: string | string[] | undefined) {
  if (Array.isArray(value)) return value[0];
  return value;
}

function cleanUrl(url: string) {
  return url.replace(/\/$/, "");
}

function makeAbsoluteUrl(url: string | undefined, siteOrigin: string) {
  if (!url) return `${siteOrigin}${blogHero.src}`;

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  if (url.startsWith("/")) {
    return `${siteOrigin}${url}`;
  }

  return `${siteOrigin}/${url}`;
}

function normalizeArray(value: any): any[] {
  if (Array.isArray(value)) return value;

  if (Array.isArray(value?.data)) return value.data;
  if (Array.isArray(value?.blogs)) return value.blogs;
  if (Array.isArray(value?.posts)) return value.posts;
  if (Array.isArray(value?.items)) return value.items;

  return [];
}

function getBlogDate(item: BlogItem) {
  return item.datetime || item.date || item.createdAt || null;
}

function getBlogImage(item: BlogItem): string | StaticImageData {
  return item.image || blogHero;
}

function getBlogId(item: BlogItem, index: number) {
  return item._id || item.id || item.slug || String(index);
}

function getTopicId(topic: TopicItem, index: number) {
  return topic._id || topic.id || topic.slug || String(index);
}

function removeDuplicatePosts(posts: BlogItem[]) {
  const seen = new Set<string>();

  return posts.filter((post) => {
    if (!post?.slug || !post?.title) return false;

    if (seen.has(post.slug)) return false;

    seen.add(post.slug);
    return true;
  });
}

function BlogCard({ item, index }: { item: BlogItem; index: number }) {
  const blogDate = getBlogDate(item);
  const topicName = item?.topic?.name || "Insight";

  return (
    <motion.article
      initial={false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{
        duration: 0.45,
        delay: Math.min(index * 0.04, 0.24),
      }}
      className="group"
    >
      <Link
        href={`/blog/${item.slug}`}
        aria-label={`Read article: ${item.title}`}
        className="block h-full overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:shadow-[0_24px_70px_rgba(15,23,42,0.10)] dark:border-slate-800 dark:bg-slate-950"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-slate-100 dark:bg-slate-900">
          <Image
            src={getBlogImage(item)}
            alt={item.title}
            fill
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 33vw, 25vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/50 via-transparent to-transparent" />

          <div className="absolute left-4 top-4 rounded-full border border-white/20 bg-white/15 px-3 py-1 backdrop-blur-md">
            <span className="text-[9px] font-black uppercase tracking-[0.22em] text-white">
              {topicName}
            </span>
          </div>
        </div>

        <div className="p-5">
          <div className="mb-3 flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
            <SlCalender className="text-blue-600 dark:text-blue-500" />

            <span>
              {blogDate ? moment(blogDate).format("MMM DD, YYYY") : "Latest"}
            </span>
          </div>

          <h3 className="line-clamp-2 text-xl font-black leading-tight tracking-tight text-slate-950 transition-colors duration-300 group-hover:text-blue-600 dark:text-white dark:group-hover:text-blue-500">
            {item.title}
          </h3>

          {item.excerpt && (
            <p className="mt-3 line-clamp-2 text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
              {item.excerpt}
            </p>
          )}

          <div className="mt-5 flex items-center justify-between">
            <span aria-hidden="true" className="text-[10px] font-black uppercase tracking-[0.24em] text-blue-600 dark:text-blue-500">
              Read article
            </span>

            <span className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition-all duration-300 group-hover:border-blue-600 group-hover:bg-blue-600 group-hover:text-white dark:border-slate-800">
              →
            </span>
          </div>
        </div>
      </Link>
    </motion.article>
  );
}

export default function Blog({
  data,
  topicsData,
  sections,
  pagination,
  canonicalUrl,
  unavailable = false,
}: BlogPageProps) {
  const { topics: contextTopics } = useTopicContext();

  const posts = useMemo(() => removeDuplicatePosts(data || []), [data]);

  const topics = useMemo(() => {
    if (Array.isArray(topicsData) && topicsData.length > 0) return topicsData;
    if (Array.isArray(contextTopics) && contextTopics.length > 0) {
      return contextTopics;
    }

    return [];
  }, [topicsData, contextTopics]);

  const siteOrigin = useMemo(() => {
    try {
      return new URL(canonicalUrl).origin;
    } catch {
      return "https://predien.vercel.app";
    }
  }, [canonicalUrl]);

  const ogImage = makeAbsoluteUrl(blogHero.src, siteOrigin);

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    blogPost: [...posts, ...sections.flatMap(section => section.posts)].map(post => ({ "@type": "BlogPosting", headline: post.title, url: `${siteOrigin}/blog/${encodeURIComponent(post.slug)}` })),
    name: "Predien Engineering Journal",
    description: PAGE_DESCRIPTION,
    url: canonicalUrl,
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: `${siteOrigin}/predien.png`,
      },
    },
  };

  return (
    <div className="selection:bg-blue-500 selection:text-white">
      <Head>
        <title>{PAGE_TITLE}</title>

        <link rel="canonical" href={canonicalUrl} />
        <link rel="icon" href="/predien.png" />

        <meta name="description" content={PAGE_DESCRIPTION} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        {(unavailable || pagination?.search || pagination?.filter || pagination?.order === "asc") && <meta name="robots" content="noindex, follow" key="robots" />}

        <meta property="og:type" content="website" />
        <meta property="og:title" content={PAGE_TITLE} />
        <meta property="og:description" content={PAGE_DESCRIPTION} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={ogImage} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={PAGE_TITLE} />
        <meta name="twitter:description" content={PAGE_DESCRIPTION} />
        <meta name="twitter:image" content={ogImage} />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(websiteSchema),
          }}
        />
      </Head>

      <Header />

      <section className="relative flex min-h-[82vh] items-center overflow-hidden bg-white pt-24 transition-colors duration-700 dark:bg-[#020617]">
        <div className="pointer-events-none absolute inset-0 opacity-0 dark:opacity-20">
          <div className="absolute right-[-10%] top-[-10%] h-[640px] w-[640px] rounded-full bg-blue-600/30 blur-[150px]" />
        </div>

        <div className="relative z-10 mx-auto w-full max-w-[1400px] px-6 md:px-8">
          <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12">
            <motion.div
              initial={false}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-8 lg:col-span-7"
            >
              <AnchorHeadingPage text="The Engineering Journal" />

              <h1 className="!text-5xl !font-semibold tracking-tight md:!text-7xl">Software development<br /><span className="text-blue-600">insights & guides.</span></h1>

              <SubHeadingPage text="Deep dives into software architecture, minimalist design, scalable automation, and smarter digital product systems." />

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href={pagination ? "#articles" : "/blog?view=all#articles"}
                  className="inline-flex items-center gap-4 rounded-full bg-blue-600 px-6 py-4 text-sm font-black uppercase tracking-[0.16em] text-white transition-all duration-300 hover:-translate-y-0.5 hover:bg-blue-700 hover:shadow-xl hover:shadow-blue-600/20"
                >
                  {pagination ? "Explore Articles" : "Browse the Archive"}
                  <HiArrowLongDown className="text-xl" />
                </Link>

                <Link
                  href={pagination ? "/blog#topics" : "#topics"}
                  className="inline-flex items-center rounded-full border border-slate-200 px-6 py-4 text-sm font-black uppercase tracking-[0.16em] text-slate-700 transition-all duration-300 hover:border-blue-600 hover:text-blue-600 dark:border-slate-800 dark:text-slate-300"
                >
                  Browse Topics
                </Link>
              </div>

            </motion.div>

            <motion.div
              initial={false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.8, delay: 0.15 }}
              className="relative hidden lg:col-span-5 lg:block"
            >
              <div className="relative z-10 aspect-[4/5] overflow-hidden rounded-[44px] border border-slate-100 bg-slate-100 shadow-[0_50px_100px_-35px_rgba(15,23,42,0.35)] dark:border-white/10">
                <Image
                  src={blogHero}
                  alt="Predien Engineering Journal"
                  priority
                  sizes="40vw"
                  className="h-full w-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 to-transparent" />

                <div className="absolute bottom-8 left-8 right-8 rounded-3xl border border-white/10 bg-white/10 p-5 backdrop-blur-xl">
                  <p className="text-[10px] font-black uppercase tracking-[0.28em] text-blue-200">
                    Built for builders
                  </p>
                  <p className="mt-2 text-xl font-black leading-tight text-white">
                    Practical engineering insights for scalable digital products.
                  </p>
                </div>
              </div>

              <div className="pointer-events-none absolute -right-7 -top-7 h-full w-full rounded-[44px] border border-slate-200 dark:border-blue-500/20" />
            </motion.div>
          </div>
        </div>
      </section>

      <main
        id="articles"
        className="bg-slate-50 py-16 transition-colors duration-700 dark:bg-[#01040f]"
      >
        <div className="mx-auto max-w-[1400px] px-6 md:px-8">
          {(pagination || posts.length > 0) && <div className="mb-8 flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="text-4xl font-black tracking-tight">{pagination ? "Article archive" : "Latest articles"}</h2>
            {pagination && <p className="text-sm text-slate-500">{pagination.total} articles</p>}
          </div>}

          {unavailable && (
            <div className="mb-8 rounded-3xl border border-amber-200 bg-amber-50 p-5 text-sm font-semibold text-amber-800">
              Articles are temporarily unavailable because the API did not
              respond correctly. This page is returning a temporary status
              instead of showing a fake empty blog list.
            </div>
          )}

          {pagination && <ListingControls path="/blog" state={pagination} filters={topics.filter(topic => Boolean(topic.slug)).map(topic => ({ name: topic.name, slug: topic.slug! }))} filterLabel="Category" archive />}
          {posts.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
              {posts.map((item, index) => (
                <BlogCard key={getBlogId(item, index)} item={item} index={index} />
              ))}
            </div>
          ) : sections.length === 0 && (
            <div className="rounded-[32px] border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-slate-950">
              <h3 className="text-2xl font-black text-slate-950 dark:text-white">
                No articles found
              </h3>

              <p className="mx-auto mt-3 max-w-xl text-sm font-medium leading-relaxed text-slate-500 dark:text-slate-400">
                {pagination?.search || pagination?.filter ? "No articles match these filters." : "No articles have been published yet."}
              </p>
            </div>
          )}
          {pagination ? <ListingPagination path="/blog" state={pagination} archive /> : <Link className="mt-6 inline-block text-blue-600 underline" href="/blog?view=all#articles">Browse all articles</Link>}
        </div>
      </main>

      {!pagination && <section
        id="topics"
        className="bg-white py-16 transition-colors duration-700 dark:bg-[#020617]"
      >
        <div className="mx-auto max-w-[1400px] px-6 md:px-8">
          <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-3 text-[10px] font-black uppercase tracking-[0.35em] text-blue-600 dark:text-blue-500">
                Explore by Topic
              </p>

              <h2 className="text-4xl font-black tracking-tighter text-slate-950 dark:text-white">
                Choose your focus
                <span className="text-blue-600 dark:text-blue-500">.</span>
              </h2>
            </div>


            <Link href={`/blog/category`} className={`text-blue-600 dark:text-blue-500 underline hover:no-underline`}>
              Browse all blog categories
            </Link>
          </div>

          <CategorySections sections={sections} />

        </div>
      </section>}

      <Footer />
    </div>
  );
}

export async function getServerSideProps({ res, query }: GetServerSidePropsContext) {
  const canonicalUrl = `${SITE_URL}/blog`;
  try {
    const archive = query.view === "all" || typeof query.topic === "string";
    if (archive) {
      const topic = typeof query.topic === "string" ? query.topic : typeof query.filter === "string" ? query.filter : undefined;
      const { posts, topics, pagination, category } = await loadBlogListing(topic, { ...query, filter: undefined });
      const archiveUrl = `${canonicalUrl}?view=all${pagination.page > 1 ? `&page=${pagination.page}` : ""}`;
      res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600");
      return { props: { data: posts, sections: [], topicsData: topics, pagination: { ...pagination, filter: category?.slug || "" }, canonicalUrl: archiveUrl } };
    }
    const [{ posts, topics }, sections] = await Promise.all([loadBlogListing(), loadBlogSections()]);
    const sectionPosts = new Set(sections.flatMap(section => section.posts.map(post => post.slug)));
    res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=600");
    return { props: { data: posts.filter((post: any) => !sectionPosts.has(post.slug)).slice(0, 4), sections, topicsData: topics, canonicalUrl } };
  } catch {
    res.statusCode = 503;
    res.setHeader("Cache-Control", "private, no-store");
    return { props: { data: [], sections: [], topicsData: [], canonicalUrl, unavailable: true } };
  }
}
