import Image from "next/image";
import Link from "next/link";
import workspace from "@/assets/blog.jpg";
import { HiOutlineArrowUpRight } from "react-icons/hi2";

export default function Introduction() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate flex min-h-[100svh] w-full items-center overflow-hidden bg-stone-900 px-6 pb-20 pt-36 text-white sm:px-12 lg:px-20">
      <Image src={workspace} alt="" fill priority sizes="100vw" quality={75} className="-z-20 object-cover object-center" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-black/80 via-black/60 to-black/25" />
      <div className="mx-auto w-full max-w-7xl">
        <p className="mb-7 text-[11px] font-medium uppercase tracking-[.25em] text-white/75">Predien / Digital product studio</p>
        <h1 id="hero-title" className="max-w-4xl !text-5xl !font-medium !leading-[1.04] tracking-[-.045em] sm:!text-7xl lg:!text-[92px]">Your next idea.<br />Built for the real world.</h1>
        <p className="mb-9 mt-7 max-w-lg text-base leading-7 text-white/80 sm:text-lg sm:leading-8">Custom software, websites, and mobile apps. Designed with care. Built to move your business forward.</p>
        <Link href="/contact#contact" className="inline-flex min-h-14 items-center justify-center gap-8 rounded-full bg-white px-7 py-4 text-sm font-medium text-stone-900 transition-colors hover:bg-stone-200 focus-visible:outline-white">Let’s talk about your project <HiOutlineArrowUpRight aria-hidden="true" className="text-xl" /></Link>
      </div>
      <div className="absolute bottom-7 left-6 right-6 mx-auto flex max-w-7xl justify-between border-t border-white/25 pt-4 text-[10px] uppercase tracking-[.16em] text-white/65 sm:left-12 sm:right-12"><span>Design with purpose. Build with precision.</span><span className="hidden sm:block">Bangladesh · Working worldwide</span></div>
    </section>
  );
}
