import { ThemeProvider } from "@/context/ThemeContext";
import "@/styles/globals.css";
import type { AppProps } from "next/app";
import "aos/dist/aos.css";
import Spinner from "@/components/Spinner";
import { useEffect, useState } from "react";

import Head from "next/head";
import ScrollToTop from "@/components/common/scrollToTop";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Script from "next/script";
import { useRouter } from "next/router";
import { MotionConfig } from "framer-motion";
import { SessionProvider } from "next-auth/react";
import { TopicProvider } from "@/context/TopicContext";
import { SITE_URL } from "@/lib/seo";
import { KeywordProvider } from "@/context/KeywordContext";

export default function App({
  Component,
  pageProps: { session, ...pageProps },
}: AppProps) {
  const { pathname, events } = useRouter();
  const [blogLoading, setBlogLoading] = useState(false);
  useEffect(() => {
    const start = (url: string) => setBlogLoading(/^[/](?:blog|admin[/]blogs)(?:[/#?]|$)/.test(url));
    const finish = () => setBlogLoading(false);
    events.on("routeChangeStart", start);
    events.on("routeChangeComplete", finish);
    events.on("routeChangeError", finish);
    return () => {
      events.off("routeChangeStart", start);
      events.off("routeChangeComplete", finish);
      events.off("routeChangeError", finish);
    };
  }, [events]);
  const privatePage = pathname.startsWith("/admin") || pathname.includes("/create") || pathname.startsWith("/job/apply") || pathname === "/404";

  useEffect(() => {
    let active = true;
    void import("aos").then(({ default: AOS }) => {
      if (!active) return;
      AOS.init({
        duration: 1000,
        once: true,
        easing: "ease-in-out",
        disable: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
      });
      AOS.refresh();
    });
    return () => { active = false; };
  }, []);


  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "Predien",
    url: `${SITE_URL}/`,
    mainEntityOfPage: `${SITE_URL}/`,
  };

  return (
    // Apply the variable and the className to the wrapper
    <div className="font-sans" >
      {blogLoading && <div className="pointer-events-none fixed bottom-6 left-1/2 z-[210] grid size-12 -translate-x-1/2 place-items-center rounded-full border border-stone-200 bg-white text-slate-900 shadow-lg"><Spinner label="Loading blog…" /></div>}
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Head>
        <title>Predien | Software development agency</title>
        {privatePage && <link rel="stylesheet" href="https://fonts.googleapis.com/icon?family=Material+Icons" />}
        <meta name="viewport" content="width=device-width, initial-scale=1" />

        {/* Verification & Adsense Config */}

        <meta name="google-adsense-account" content="ca-pub-9169170789711891" />

        {/* Global Meta Tags (Static) */}
        <meta name="robots" content={privatePage ? "noindex, nofollow" : "index, follow"} key="robots" />
        <meta name="author" content="Md Marful Islam" />
        <meta property="og:site_name" content="Predien" />
        <meta property="al:ios:app_name" content="Predien" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:site" content="@predien" />

        {/* Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
        />

        {/* Use a standard script tag for AdSense to avoid the data-nscript error */}
      </Head>
      {!privatePage && <><Script src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9169170789711891" strategy="lazyOnload" crossOrigin="anonymous" />
      <Script src="https://www.googletagmanager.com/gtag/js?id=G-4EW3H102VV" strategy="lazyOnload" />
      <Script id="google-analytics" strategy="lazyOnload">{`window.dataLayer = window.dataLayer || []; function gtag(){dataLayer.push(arguments);} gtag('js', new Date()); gtag('config', 'G-4EW3H102VV');`}</Script></>}
      <ThemeProvider>
        <SessionProvider session={session}>
          <TopicProvider>
            <KeywordProvider>
              <div className="font-sans">
                <MotionConfig reducedMotion="user">
                  <div id="main-content" tabIndex={-1}><Component {...pageProps} /></div>
                </MotionConfig>
                <ScrollToTop />
                <ToastContainer position="bottom-right" />
              </div>
            </KeywordProvider>
          </TopicProvider>
        </SessionProvider>
      </ThemeProvider>
    </div>
  );
}
