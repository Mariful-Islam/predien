import Link from "next/link";
import { useRouter } from "next/router";
import { HiOutlineArrowUpRight } from "react-icons/hi2";
import { GoProject, GoPackage, GoPencil, GoBriefcase, GoCommentDiscussion, GoTag, GoHash } from "react-icons/go";
const items = [
  ["Projects", "projects", GoProject], ["Products", "products", GoPackage],
  ["Journal", "blogs", GoPencil], ["Careers", "jobs", GoBriefcase],
  ["Applications", "applications", GoBriefcase], ["Enquiries", "enquiries", GoCommentDiscussion],
  ["Reviews", "reviews", GoCommentDiscussion], ["Categories", "topics", GoTag], ["Keywords", "keywords", GoHash],
] as const;
export default function AdminSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const router = useRouter();
  return <div className="flex h-full flex-col bg-[#f0efe9] px-5 py-8">
    <Link href="/admin" onClick={onNavigate} className="px-3 text-2xl font-semibold tracking-[-.07em]">predien<span className="ml-1 text-sm text-stone-400">®</span></Link>
    <div className="mb-10 mt-6 flex items-center gap-3 rounded-xl border border-stone-200 bg-white/60 p-3"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#dce4cf] text-sm font-semibold">P</span><div><p className="text-sm font-medium">Studio workspace</p><p className="mt-0.5 text-[11px] text-stone-500">Administration</p></div></div>
    <p className="mb-3 px-3 text-[10px] font-medium uppercase tracking-[.2em] text-stone-400">Content library</p>
    <nav aria-label="Admin navigation" className="space-y-1">{items.map(([label, path, Icon]) => {
      const active = router.pathname.split("/")[2] === path;
      return <Link key={path} href={`/admin/${path}`} onClick={onNavigate} aria-current={active ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-3 text-sm transition-colors ${active ? "bg-white font-medium text-stone-900 shadow-sm" : "text-stone-500 hover:bg-white/60 hover:text-stone-900"}`}><Icon className="text-lg" />{label}{active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#66784e]" />}</Link>;
    })}</nav>
    <div className="mt-auto pt-16"><div className="mb-5 border-t border-stone-200" /><Link href="/" className="flex items-center justify-between px-3 text-xs text-stone-500">View live website <HiOutlineArrowUpRight /></Link><p className="mt-6 px-3 text-[10px] text-stone-400">PREDIEN STUDIO / WORKSPACE</p></div>
  </div>;
}
