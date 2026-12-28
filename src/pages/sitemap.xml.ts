import { GetServerSideProps } from "next";
import { SitemapStream, streamToPromise } from "sitemap";
import { createRepository } from "@/lib/repository.cjs";
import { SITE_URL } from "@/lib/seo";

interface PageInfo {
  url: string;
  changefreq: string;
  priority: number;
}

// Define your static pages here
const pages: PageInfo[] = [
  { url: "/services", changefreq: "monthly", priority: 0.9 },
  { url: "/product", changefreq: "weekly", priority: 0.8 },
  { url: "/", changefreq: "daily", priority: 1.0 },
  { url: "/blog/category", changefreq: "weekly", priority: 0.7 },
  { url: "/blog", changefreq: "daily", priority: 1.0 },
  { url: "/job", changefreq: "daily", priority: 1.0 },
  { url: "/contact", changefreq: "weekly", priority: 0.7 },
  { url: "/services/custom-software-development", changefreq: "daily", priority: 1.0 },
  { url: "/services/mobile-application-development", changefreq: "daily", priority: 1.0  },
  { url: "/services/desktop-application-development", changefreq: "daily", priority: 1.0 },
  { url: "/services/data-extraction", changefreq: "daily", priority: 1.0 },
  { url: "/services/wordpress-development", changefreq: "daily", priority: 1.0 },
  { url: "/services/geographic-information-system", changefreq: "daily", priority: 1.0 },
  { url: "/services/ui-ux-development", changefreq: "daily", priority: 1.0 },

  // Add more static pages here
];



export const getServerSideProps: GetServerSideProps = async ({ res }) => {
  try {
    const sources = [
      { entity: "Blog", route: "blog" }, { entity: "Job", route: "job" },
      { entity: "Project", route: "projects" }, { entity: "Product", route: "product" },
      { entity: "Topic", route: "blog/category" },
    ];
    const results = await Promise.allSettled(sources.map(async ({ entity, route }) => {
      const items = await createRepository(entity).list({}, { exclude: ["description", "meta", "image", "keywords"] });
      return items.filter((item: any) => item.slug).map((item: any) => ({
        url: `/${route}/${encodeURIComponent(item.slug)}`,
        lastmod: item.updatedAt || item.date || item.post_date || undefined,
        changefreq: "weekly", priority: 0.7,
      }));
    }));
    const dynamicPages = new Map(results.flatMap(result => result.status === "fulfilled" ? result.value : [])
      .map(page => [page.url, page]));
    const BASE_URL = SITE_URL;

    const sitemap = new SitemapStream({ hostname: BASE_URL });

    // Push each page to the sitemap stream
    pages.forEach((page) => sitemap.write(page));
    dynamicPages.forEach((page) => sitemap.write(page));

    sitemap.end();

    // Generate the sitemap XML
    const sitemapXML = await streamToPromise(sitemap).then((data) => data.toString());

    // Set the response type to XML
    res.setHeader("Content-Type", "application/xml");
    res.setHeader("Cache-Control", results.every((result) => result.status === "fulfilled")
      ? "public, s-maxage=3600, stale-while-revalidate=86400" : "public, s-maxage=60");
    res.write(sitemapXML);
    res.end();

    return { props: {} }; // We don't need to pass props here

  } catch {
    const sitemap = new SitemapStream({ hostname: SITE_URL });
    pages.forEach((page) => sitemap.write(page));
    sitemap.end();
    const xml = await streamToPromise(sitemap);
    res.setHeader("Content-Type", "application/xml");
    res.setHeader("Cache-Control", "public, s-maxage=60");
    res.end(xml);
    return { props: {} };
  }
};

// The component won't be used as it's handled by `getServerSideProps`
const Sitemap = () => {
  return null;
};

export default Sitemap;
