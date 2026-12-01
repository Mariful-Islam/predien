import Head from "next/head";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { NavItems } from "@/components/NavItems";

export default function Services() {
  const services = NavItems.find((item) => item.link === "/services")!.subItems;
  return <>
    <Head>
      <title>Software Development &amp; Design Services | Predien</title>
      <meta name="description" content="Explore Predien’s custom software, mobile and desktop apps, UI/UX design, WordPress, data extraction, and GIS development services." />
      <link rel="canonical" href="https://predien.vercel.app/services" />
    </Head>
    <Header />
    <section className="mx-auto max-w-7xl px-6 pt-36 pb-24 sm:px-12">
      <p className="text-sm font-bold uppercase tracking-widest text-blue-700 dark:text-blue-300">Our services</p>
      <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-6xl">The right expertise for your next idea.</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-slate-600 dark:text-slate-300">From your first prototype to software built to scale, find the support your product needs.</p>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {services.map((service) => <Link key={service.id} href={`/services/${service.link}`} className="group rounded-2xl border border-slate-200 p-8 transition-colors hover:border-blue-500 hover:bg-blue-50 dark:border-slate-800 dark:hover:bg-slate-900">
          <h2 className="text-xl font-bold group-hover:text-blue-600 dark:group-hover:text-blue-300">{service.name}</h2>
          <p className="mt-3 leading-relaxed text-slate-600 dark:text-slate-300">{service.description}</p>
          <span className="mt-6 inline-block font-semibold text-blue-700 dark:text-blue-300">Explore service →</span>
        </Link>)}
      </div>
      <Link href="/contact" className="mt-12 inline-flex rounded-full bg-blue-700 px-7 py-4 font-bold text-white hover:bg-blue-800">Discuss your project →</Link>
    </section>
    <Footer />
  </>;
}
