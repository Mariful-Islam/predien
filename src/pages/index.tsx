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

export default function Home() {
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
          <FAQ />
        </div>
      </main>

      <Footer />
    </div>
  );
}
