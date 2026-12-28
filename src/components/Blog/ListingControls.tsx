import { HiChevronLeft, HiChevronRight } from "react-icons/hi";
import Link from "next/link";

export type ListingState = { page: number; pages: number; search: string; filter: string; order: string; total: number };

export function ListingControls({ path, state, filters, filterLabel = "Subcategory", alphabetic = false, archive = false }: {
  path: string; state: ListingState; filters: { name: string; slug: string }[]; filterLabel?: string; alphabetic?: boolean; archive?: boolean;
}) {
  return <form key={JSON.stringify(state)} method="get" action={path} className="my-6 flex flex-wrap items-end gap-4">
    {archive && <input type="hidden" name="view" value="all" />}
    <label className="grid gap-1">Search <input className="rounded border bg-transparent p-2" name="search" type="search" defaultValue={state.search} /></label>
    {filters.length > 0 && <label className="grid gap-1">{filterLabel}
      <select className="rounded border bg-transparent p-2" name="filter" defaultValue={state.filter}>
        <option value="">All</option>
        {filters.map(option => <option key={option.slug} value={option.slug}>{option.name}</option>)}
      </select>
    </label>}
    <label className="grid gap-1">Sort <select className="rounded border bg-transparent p-2" name="order" defaultValue={state.order}>
      <option value="desc">{alphabetic ? "Z to A" : "Newest first"}</option><option value="asc">{alphabetic ? "A to Z" : "Oldest first"}</option>
    </select></label>
    <button className="rounded bg-blue-600 px-4 py-2 text-white">Apply filters</button>
    {(state.search || state.filter || state.order === "asc") && <Link className="p-2 underline" href={archive ? `${path}?view=all` : path}>Clear filters</Link>}
  </form>;
}

export function ListingPagination({ path, state, archive = false }: { path: string; state: ListingState; archive?: boolean }) {
  const href = (page: number) => {
    const query = new URLSearchParams();
    if (archive) query.set("view", "all");
    if (page > 1) query.set("page", String(page));
    if (state.search) query.set("search", state.search);
    if (state.filter) query.set("filter", state.filter);
    if (state.order === "asc") query.set("order", state.order);
    return `${path}${query.size ? `?${query}` : ""}`;
  };
  if (state.pages <= 1) return null;
  const arrow = "inline-flex size-11 items-center justify-center rounded-full border border-slate-300 text-xl dark:border-slate-700";
  return <nav aria-label="Pagination" className="mt-8 flex items-center justify-center gap-5">
    {state.page > 1
      ? <Link className={arrow} aria-label="Previous page" href={href(state.page - 1)}><HiChevronLeft aria-hidden="true" /></Link>
      : <span className={arrow + " opacity-30"} aria-hidden="true"><HiChevronLeft /></span>}
    <span>Page {state.page} of {state.pages}</span>
    {state.page < state.pages
      ? <Link className={arrow} aria-label="Next page" href={href(state.page + 1)}><HiChevronRight aria-hidden="true" /></Link>
      : <span className={arrow + " opacity-30"} aria-hidden="true"><HiChevronRight /></span>}
  </nav>;
}
