import Image from "next/image";
import { loadBlog } from "@/lib/blog-server";
import { SITE_URL, jsonLd, excerptFromContent } from "@/lib/seo";
// pages/blog/[slug].tsx

import type { GetServerSideProps, GetServerSidePropsContext } from "next";
import Head from "next/head";
import Link from "next/link";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { GoArrowLeft } from "react-icons/go";
import { SlCalender } from "react-icons/sl";

import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { parseDocument, prepareArticle } from "@/lib/rich-text";
import { slateToHtml } from "@/components/slatetoHtml";

type Topic = {
  name?: string;
  slug?: string;
};

type BlogData = {
  _id?: string;
  slug: string;
  title: string;
  description?: string;
  excerpt?: string;
  image?: string;
  date?: string;
  createdAt?: string;
  updatedAt?: string;
  topic?: Topic;
  keywords?: string[];
  trail?: { name: string; slug: string }[];
  related?: { title: string; slug: string }[];
  meta?: {
    title?: string;
    description?: string;
  };
};

type BlogPageProps = {
  data: BlogData | null;
  canonicalUrl: string;
  unavailable?: boolean;
};

function makeAbsoluteUrl(url: string | undefined, siteOrigin: string) {
  if (!url) return `${siteOrigin}/predien.png`;

  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }

  if (url.startsWith("/")) {
    return `${siteOrigin}${url}`;
  }

  return `${siteOrigin}/${url}`;
}

function formatDate(date?: string) {
  if (!date) return "";

  try {
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(date));
  } catch {
    return "";
  }
}

export default function BlogPage({
  data,
  canonicalUrl,
  unavailable = false,
}: BlogPageProps) {
  const [activeHeading, setActiveHeading] = useState("");
  const bodyRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const contentsNavRef = useRef<HTMLElement>(null);

  const siteOrigin = useMemo(() => {
    try {
      return new URL(canonicalUrl).origin;
    } catch {
      return "https://predien.vercel.app";
    }
  }, [canonicalUrl]);

  const article = useMemo(() => prepareArticle(parseDocument(data?.description), data?.title), [data?.description, data?.title]);
  const headings = useMemo(() => article.headings.filter(({ level }) => level <= 2), [article]);
  const articleHtml = useMemo(() => ({ __html: slateToHtml(article.document) }), [article]);

  useEffect(() => {
    const nav = contentsNavRef.current;
    const link = nav?.querySelector('[aria-current="location"]');
    if (!nav || !link) return;

    const viewport = nav.getBoundingClientRect();
    const item = link.getBoundingClientRect();
    if (item.top < viewport.top) nav.scrollTop += item.top - viewport.top;
    else if (item.bottom > viewport.bottom) nav.scrollTop += item.bottom - viewport.bottom;
  }, [activeHeading, headings]);

  useEffect(() => {
    const body = bodyRef.current;
    const progress = progressRef.current;
    if (!body || !progress) return;

    const header = document.querySelector("header");
    const scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      const bounds = body.getBoundingClientRect();
      const readingTop = header?.getBoundingClientRect().bottom ?? 0;
      const distance = bounds.height - (window.innerHeight - readingTop);
      const fraction = distance > 0
        ? Math.max(0, Math.min(1, (readingTop - bounds.top) / distance))
        : Number(bounds.bottom <= window.innerHeight);
      progress.style.transform = `scaleX(${fraction})`;

      const atPageEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      let current = headings[0]?.id || "";
      for (const section of body.querySelectorAll<HTMLElement>("h2[id]")) {
        const margin = parseFloat(getComputedStyle(section).scrollMarginTop) || 0;
        const offset = Math.max(readingTop, scrollPadding + margin);
        if (section.getBoundingClientRect().top > offset + 1 && !atPageEnd) break;
        current = section.id;
      }
      setActiveHeading(current);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(schedule);
    observer?.observe(body);
    if (header) observer?.observe(header);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
    };
  }, [headings]);

  if (unavailable || !data) {
    return (
      <div className="font-jost selection:bg-blue-500 selection:text-white">
        <Head>
          <title>Blog Temporarily Unavailable | Predien</title>
          <meta
            name="description"
            content="This blog page is temporarily unavailable."
          />
          <meta name="robots" content="noindex, nofollow" key="robots" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <link rel="canonical" href={canonicalUrl} />
          <link rel="icon" href="/predien.png" />
        </Head>

        <div className="border-b border-slate-100 bg-white dark:border-slate-900 dark:bg-[#020617]">
          <Header />
        </div>

        <main className="flex min-h-[60vh] items-center justify-center bg-white px-6 dark:bg-[#020617]">
          <div className="max-w-xl text-center">
            <h1 className="mb-4 text-4xl font-black text-slate-950 dark:text-white">
              Blog Temporarily Unavailable
            </h1>

            <p className="mb-8 text-slate-500 dark:text-slate-400">
              We could not load this article right now. Please try again.
            </p>

            <Link
              href="/blog"
              className="inline-flex items-center gap-3 rounded-full bg-blue-500 px-6 py-3 text-sm font-bold uppercase tracking-widest text-white"
            >
              <GoArrowLeft />
              Back to Journal
            </Link>
          </div>
        </main>

        <Footer />
      </div>
    );
  }

  const pageTitle = data.meta?.title
    ? `Predien | ${data.meta.title}`
    : `Predien | ${data.title}`;

  const pageDescription =
    data.meta?.description ||
    data.excerpt ||
    excerptFromContent(data.description) ||
    `Read ${data.title} on Predien.`;

  const imageUrl = makeAbsoluteUrl(data.image, siteOrigin);
  const formattedDate = formatDate(data.date || data.createdAt);

  const breadcrumbs = [
    { name: "Home", url: siteOrigin },
    { name: "Blog", url: `${siteOrigin}/blog` },
    ...(data.trail || []).map(topic => ({ name: topic.name, url: `${siteOrigin}/blog/category/${encodeURIComponent(topic.slug)}` })),
    { name: data.title, url: canonicalUrl },
  ];
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: breadcrumbs.map(({ name, url }, index) => ({
      "@type": "ListItem", position: index + 1, name, item: url,
    })),
  };
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: data.title,
    keywords: data.keywords?.join(", "),
    articleSection: data.topic?.name,
    description: pageDescription,
    image: [imageUrl],
    datePublished: data.date || data.createdAt,
    dateModified: data.updatedAt || data.date || data.createdAt,
    author: {
      "@type": "Organization",
      name: "Predien",
    },
    publisher: {
      "@type": "Organization",
      name: "Predien",
      logo: {
        "@type": "ImageObject",
        url: `${siteOrigin}/predien.png`,
      },
    },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonicalUrl,
    },
  };

  return (
    <div className="font-jost selection:bg-blue-500 selection:text-white">
      <Head>
        <title>{pageTitle}</title>

        <meta name="description" content={pageDescription} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="robots" content="index, follow, max-image-preview:large" key="robots" />

        <link rel="icon" href="/predien.png" />
        <link rel="canonical" href={canonicalUrl} />

        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbSchema) }} />
        <meta property="og:type" content="article" />
        {(data.date || data.createdAt) && <meta property="article:published_time" content={data.date || data.createdAt} />}
        {data.updatedAt && <meta property="article:modified_time" content={data.updatedAt} />}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: siteOrigin }, { "@type": "ListItem", position: 2, name: "Blog", item: `${siteOrigin}/blog` }, { "@type": "ListItem", position: 3, name: data.title, item: canonicalUrl }] }) }} />
        <meta property="og:title" content={pageTitle} />
        <meta property="og:description" content={pageDescription} />
        <meta property="og:url" content={canonicalUrl} />
        <meta property="og:image" content={imageUrl} />

        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={pageTitle} />
        <meta name="twitter:description" content={pageDescription} />
        <meta name="twitter:image" content={imageUrl} />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(articleSchema),
          }}
        />
      </Head>

      <div className="border-b border-slate-100 bg-white transition-colors duration-500 dark:border-slate-900 dark:bg-[#020617]">
        <Header />
      </div>

      <div ref={progressRef} aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[101] h-[3px] origin-left scale-x-0 bg-blue-500" />

      <main className="bg-white transition-colors duration-500 dark:bg-[#020617]">
        <div className="mx-auto max-w-[1400px] px-6 py-10 md:px-12">
          <nav aria-label="Breadcrumb" className="mb-8 mt-8 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            {breadcrumbs.slice(0, -1).map(({ name, url }) => <React.Fragment key={url}>
              <Link className="hover:text-blue-600" href={url.slice(siteOrigin.length) || "/"}>{name}</Link>
              <span aria-hidden="true">/</span>
            </React.Fragment>)}
            <span aria-current="page">{data.title}</span>
          </nav>

          <article className={headings.length ? "grid min-w-0 items-start gap-x-16 lg:grid-cols-[minmax(0,1fr)_300px]" : "min-w-0"}>
            <div className="min-w-0 lg:col-start-1 lg:row-start-1">
              <h1 className="mb-8 max-w-4xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] text-slate-950 dark:text-white md:text-5xl lg:text-6xl">
                {data.title}
              </h1>

              <div className="flex flex-wrap items-center gap-4 border-b border-slate-200/80 pb-7 text-[11px] font-bold uppercase tracking-[0.18em] text-slate-500 dark:border-slate-800">
                {formattedDate && (
                  <div className="flex items-center gap-3">
                    <SlCalender className="text-blue-500" size={20} />
                    <span>{formattedDate}</span>
                  </div>
                )}
              </div>

              {data.image && (
                <div className="mb-14 mt-9 overflow-hidden rounded-[28px] border border-slate-200/70 bg-slate-100 shadow-[0_24px_70px_-35px_rgba(15,23,42,0.35)] dark:border-slate-800 dark:bg-slate-900 md:rounded-[36px]">
                  <Image src={data.image!} alt={data.title} width={1200} height={675}
                    sizes="(max-width: 1024px) 100vw, 850px" className="h-auto w-full object-cover" />
                </div>
              )}
            </div>
            {headings.length > 0 && <aside className="mt-6 w-full min-w-0 lg:sticky lg:top-24 lg:col-start-2 lg:row-start-1 lg:row-span-2 lg:mt-0 lg:self-start">
              <section aria-label="Table of contents" className="flex max-h-[45dvh] flex-col rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-[0_16px_50px_-35px_rgba(15,23,42,0.4)] backdrop-blur dark:border-slate-800 dark:bg-slate-950/90 sm:p-6 lg:max-h-[calc(100dvh-7rem)]">
                <div className="shrink-0 space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="text-[10px] font-black uppercase tracking-[0.32em] text-blue-600">
                      Contents
                    </h2>
                    <span className="text-[10px] font-semibold tabular-nums text-slate-400">{String(headings.findIndex((item) => item.id === activeHeading) + 1).padStart(2, "0")} / {String(headings.length).padStart(2, "0")}</span>
                  </div>
                  <div className="h-px w-full bg-slate-100 dark:bg-slate-900" />
                </div>
                <nav ref={contentsNavRef} aria-label="Article contents" tabIndex={0} className="mt-5 flex min-h-0 flex-col gap-1 overflow-y-auto break-words [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  {headings.map((heading) => {
                    const isActive = activeHeading === heading.id;
                    return (
                      <a
                        key={heading.id}
                        href={`#${encodeURIComponent(heading.id)}`}
                        aria-current={isActive ? "location" : undefined}
                        className={`group relative shrink-0 rounded-lg py-2.5 pl-4 pr-2 text-left text-[13px] leading-snug transition-all duration-200 ${
                          isActive
                            ? "bg-blue-50 font-semibold text-blue-700 dark:bg-blue-500/10 dark:text-blue-300"
                            : "font-medium text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-900 dark:hover:text-white"
                        }`}
                      >
                        <span
                          className={`absolute left-0 top-1/2 w-[2px] -translate-y-1/2 rounded-full bg-blue-500 transition-all duration-300 ${
                            isActive
                              ? "h-5"
                              : "h-0 group-hover:h-full"
                          }`}
                        />
                        {heading.text}
                      </a>
                    );
                  })}
                </nav>
              </section>
            </aside>}
            <div className="min-w-0 lg:col-start-1 lg:row-start-2">
              <div
                ref={bodyRef}
                className="prose prose-lg mt-10 max-w-none break-words prose-slate md:prose-xl
                prose-headings:font-bold prose-headings:tracking-[-0.03em] prose-headings:text-slate-950 prose-h2:mb-5 prose-h2:mt-16 prose-h2:text-3xl prose-h3:mt-12 prose-h3:text-2xl
                prose-p:font-normal prose-p:leading-[1.85] prose-p:text-slate-600 prose-p:my-6
                prose-strong:font-semibold prose-strong:text-slate-900 prose-a:font-medium prose-a:text-blue-600 prose-a:underline decoration-blue-200 underline-offset-4 hover:decoration-blue-500
                prose-li:my-2 prose-li:leading-relaxed prose-blockquote:border-blue-500 prose-blockquote:bg-blue-50/60 prose-blockquote:px-6 prose-blockquote:py-2 prose-table:my-9 prose-th:bg-slate-50 prose-th:font-semibold prose-td:border-slate-200
                dark:prose-invert dark:prose-headings:text-white dark:prose-p:text-slate-300 dark:prose-strong:text-white dark:prose-blockquote:bg-slate-900/70 dark:prose-th:bg-slate-900 dark:prose-td:border-slate-700"
                dangerouslySetInnerHTML={articleHtml}
              />
              {data.keywords && data.keywords.length > 0 && (
                <div className="mt-12 flex flex-wrap gap-3">
                  {data.keywords.map((keyword, index) => (
                    <span
                      key={`${keyword}-${index}`}
                      className="rounded-full bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-600 dark:bg-slate-900 dark:text-slate-300"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </article>
          {!!data.related?.length && <section className="mt-14 border-t pt-8">
            <h2 className="mb-4 text-2xl font-semibold">Related reading</h2>
            <ul className="grid gap-4 md:grid-cols-2">
              {data.related.map(post => <li key={post.slug}>
                <Link className="block rounded-xl border p-4 font-medium hover:text-blue-600" href={`/blog/${encodeURIComponent(post.slug)}`}>{post.title}</Link>
              </li>)}
            </ul>
          </section>}
          <Link className="mt-8 inline-block text-blue-600 underline" href="/blog#articles">Browse the article archive</Link>
        </div>
      </main>

      <Footer />
    </div>
  );
}

export const getServerSideProps: GetServerSideProps<BlogPageProps> = async (
  context: GetServerSidePropsContext,
) => {
  const slug = context.params?.slug;

  if (!slug || typeof slug !== "string") {
    return {
      notFound: true,
    };
  }

  const siteUrl = SITE_URL;

  const canonicalUrl = `${siteUrl}/blog/${encodeURIComponent(slug)}`;

  try {
    const data = await loadBlog(slug);

    if (!data) {
      return {
        notFound: true,
      };
    }

    // Cache only successful blog responses.
    context.res.setHeader(
      "Cache-Control",
      "public, s-maxage=60, stale-while-revalidate=300",
    );

    return {
      props: {
        data,
        canonicalUrl,
        unavailable: false,
      },
    };
  } catch (error) {
    console.error(`SSR blog load failed for "${slug}":`, error);

    // Do not cache a failed first request on Vercel.
    context.res.setHeader(
      "Cache-Control",
      "private, no-store, no-cache, max-age=0, must-revalidate",
    );

    context.res.statusCode = 503;
    return {
      props: {
        data: null,
        canonicalUrl,
        unavailable: true,
      },
    };
  }
};
