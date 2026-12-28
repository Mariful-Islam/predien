import { useSession } from "next-auth/react";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { motion } from "framer-motion";
import { HiOutlineMenu, HiOutlineX } from "react-icons/hi";
import Head from "next/head";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import AdminHeader from "./AdminHeader";
import AdminSidebar from "./AdminSidebar";
const names: Record<string, string> = { applications: "Applications", enquiries: "Enquiries", projects: "Projects", products: "Products", blogs: "Journal", jobs: "Careers", reviews: "Reviews", topics: "Categories", keywords: "Keywords" };
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (status === "unauthenticated") router.replace("/admin/login"); }, [status, router]);
  const title = names[router.pathname.split("/")[2]] || "Workspace";
  if (status !== "authenticated") return <div role="status" aria-label="Loading workspace" className="min-h-screen bg-[#f7f6f2] p-8"><Skeleton className="mb-12 h-10 w-48" /><Skeleton className="mb-6 h-16 w-2/3" />{[0,1,2,3].map(i => <Skeleton key={i} className="mb-4 h-16 w-full" />)}<span className="sr-only">Loading workspace…</span></div>;
  return <div className="admin-ui min-h-screen bg-[#f7f6f2] text-stone-900">
    <Head><title>{title} · Predien Studio</title></Head>
    <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-stone-200 lg:block"><AdminSidebar /></aside>
    <div className="px-5 sm:px-10 lg:ml-64 lg:px-12">
      <div className="flex items-center gap-3"><Dialog.Root open={open} onOpenChange={setOpen}><Dialog.Trigger asChild><Button size="icon" variant="outline" className="shrink-0 lg:hidden" aria-label="Open navigation"><HiOutlineMenu className="text-xl" /></Button></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[100] bg-stone-950/40 backdrop-blur-sm" /><Dialog.Content className="admin-ui fixed inset-y-0 left-0 z-[101] w-[min(85vw,300px)] text-stone-900 shadow-xl"><Dialog.Title className="sr-only">Workspace navigation</Dialog.Title><Dialog.Description className="sr-only">Choose a content section.</Dialog.Description><AdminSidebar onNavigate={() => setOpen(false)} /><Dialog.Close asChild><Button variant="ghost" size="icon" className="absolute right-3 top-6" aria-label="Close navigation"><HiOutlineX /></Button></Dialog.Close></Dialog.Content></Dialog.Portal></Dialog.Root><div className="min-w-0 flex-1"><AdminHeader /></div></div>
      <motion.div key={router.asPath} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .25 }} className="mx-auto max-w-[1400px] pb-16 pt-10 sm:pt-14">
        <div className="mb-9"><p className="mb-3 text-[10px] font-medium uppercase tracking-[.22em] text-stone-400">Your content, considered.</p><h1 className="text-4xl font-medium tracking-[-.045em] sm:text-5xl">{title}<span className="text-[#87976c]">.</span></h1><p className="mt-3 text-sm text-stone-500">{router.pathname.endsWith("create") ? "Make something worth sharing." : router.pathname.endsWith("edit") ? "Refine the details. Keep your content current." : "A place to shape, organize, and share your work."}</p></div>
        <div className="min-w-0">{children}</div>
      </motion.div>
    </div>
  </div>;
}
