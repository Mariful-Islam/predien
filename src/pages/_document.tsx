import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html lang="en" data-scroll-behavior="smooth">
      <Head>
        {/* Favicons & Icons */}
        <link rel="icon" href="/predien.png" />
        <link rel="apple-touch-icon" href="/predien.png" />

      </Head>

      <body className="antialiased dark:bg-black bg-white dark:text-white text-black">
        <Main />
        <NextScript />

      </body>
    </Html>
  );
}
