import CategorySections, { type BlogSections } from "@/components/Blog/CategorySections";
import { loadBlogSections } from "@/lib/blog-server";
import Link from "next/link";
import dynamic from "next/dynamic";
import { SITE_URL } from "@/lib/seo";

import Footer from "@/components/Footer";
import Introduction from "@/components/Home/Introduction";
const AboutUs = dynamic(() => import("@/components/Home/AboutUs"));
const FAQ = dynamic(() => import("@/components/Home/FAQ"));
import Header from "@/components/Header";
const Team = dynamic(() => import("@/components/Home/Team"));
const Document = dynamic(() => import("@/components/Home/Document"));

const CTA = dynamic(() => import("@/components/Home/CTA"));
const Testimonials = dynamic(() => import("@/components/Home/Testmonials"));
import Head from "next/head";

export default function Home({ sections }: { sections: BlogSections }) {
  return (
    <div>
      <Head>
        <title>Predien | Custom Software, Mobile Apps &amp; UI/UX Design</title>
        <meta name="description" content="Build reliable digital products with Predien. Explore custom software development, mobile apps, WordPress, GIS, and UI/UX design services." />
        <link rel="canonical" href={`${SITE_URL}/`} />
        <meta property="og:title" content="Predien | Software Development & UI/UX Design" />
        <meta property="og:description" content="Custom software, mobile apps, and thoughtful design for your next digital product." />
        <meta property="og:type" content="website" />
        <meta property="og:url" content={`${SITE_URL}/`} />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Predien | Software Development & UI/UX Design" />
        <meta name="twitter:description" content="Custom software, websites, and mobile apps, thoughtfully built for your business." />
        <meta name="twitter:image" content={`${SITE_URL}/predien.png`} />
        <meta property="og:image" content={`${SITE_URL}/predien.png`} />
      </Head>

      <Header />
      <main>
        <Introduction />
        <div className="home-secondary">
          <Document />
          <Team />
          <AboutUs />
          <Testimonials />
          <CTA />
          <section className="mx-auto max-w-[1400px] px-6 py-16">
            <h2 className="mb-5 text-4xl font-bold">From the Engineering Journal</h2>
            <Link className="mb-8 inline-block text-blue-600 underline dark:text-blue-400" href="/blog">Visit the blog</Link>
            <CategorySections sections={sections} />
          </section>
          <FAQ />
        </div>
      </main>

      <Footer />
    </div>
  );
}

export async function getStaticProps() {
  try {
    return { props: { sections: await loadBlogSections() }, revalidate: 60 };
  } catch (error) {
    console.error("Unable to load home blog sections", error instanceof Error ? error.name : error);
    return { props: { sections: [] }, revalidate: 60 };
  }
}
