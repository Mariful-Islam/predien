import { HiChevronLeft, HiChevronRight } from "react-icons/hi";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { useTopicContext } from "@/context/TopicContext";

export function useRecordList(entity: string) {
  const { status: sessionStatus } = useSession();
  const [items, setItems] = useState<any[]>([]);
  const [query, setQuery] = useState({ page: 1, search: "", order: "desc", filter: "" });
  const [result, setResult] = useState({ page: 1, pages: 1, total: 0 });
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState("Loading…");
  const refresh = () => setRevision(value => value + 1);

  useEffect(() => {
    if (sessionStatus !== "authenticated") return;
    const controller = new AbortController();
    setStatus("Loading…");
    const params = new URLSearchParams({ ...query, page: String(query.page), entity });
    fetch(`/api/admin/records?${params}`, { signal: controller.signal })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        if (controller.signal.aborted) return;
        setItems(data.items);
        setResult(data);
        setStatus(data.total ? "" : "No matching records");
      })
      .catch(error => {
        if (!controller.signal.aborted) {
          setItems([]);
          setResult({ page: 1, pages: 1, total: 0 });
          setStatus(error.message);
        }
      });
    return () => controller.abort();
  }, [entity, query, revision, sessionStatus]);

  return { entity, items, query, setQuery, result, status, refresh };
}

export function RecordControls({ list, separatePagination = false }: { list: ReturnType<typeof useRecordList>; separatePagination?: boolean }) {
  const { topics } = useTopicContext();
  const { entity, query, setQuery, result, status } = list;
  const filterLabel: Record<string, string> = { blogs: "Category", topics: "Parent category", jobs: "Location", projects: "Type", products: "Type", reviews: "Rating", keywords: "Keyword slug" };
  const filter = (value: string) => setQuery({ ...query, page: 1, filter: value });
  const inputClass = "rounded border bg-transparent px-3 py-2";
  return <div className="mb-4 flex flex-wrap items-center gap-3">
    <input className={inputClass} type="search" aria-label="Search records" placeholder="Search records" value={query.search} onChange={event => setQuery({ ...query, page: 1, search: event.target.value })} />
    {["blogs", "topics"].includes(entity) ?
      <select className={inputClass} aria-label={filterLabel[entity]} value={query.filter} onChange={event => filter(event.target.value)}>
        <option value="">All categories</option>
        {topics.map(topic => <option key={topic._id} value={topic._id}>{topic.name}</option>)}
      </select> : entity === "reviews" ? <select className={inputClass} aria-label="Rating" value={query.filter} onChange={event => filter(event.target.value)}>
      <option value="">All ratings</option>
      {[1, 2, 3, 4, 5].map(rating => <option key={rating} value={rating}>{rating} stars</option>)}
    </select> : filterLabel[entity] && <input className={inputClass} aria-label={filterLabel[entity]} placeholder={filterLabel[entity]} value={query.filter} onChange={event => filter(event.target.value)} />}
    <select className={inputClass} aria-label="Sort records" value={query.order} onChange={event => setQuery({ ...query, page: 1, order: event.target.value })}>
      <option value="desc">Descending</option>
      <option value="asc">Ascending</option>
    </select>
    {!separatePagination && <>
    <button type="button" disabled={result.page <= 1} onClick={() => setQuery({ ...query, page: result.page - 1 })} className="disabled:opacity-40">Previous</button>
    <span>Page {result.page} of {result.pages}</span>
    <button type="button" disabled={result.page >= result.pages} onClick={() => setQuery({ ...query, page: result.page + 1 })} className="disabled:opacity-40">Next</button>
    <span role="status">{status}</span>
    </>}
    {separatePagination && status !== "Loading…" && <span role="status">{status}</span>}
  </div>;
}

export function RecordPagination({ list }: { list: ReturnType<typeof useRecordList> }) {
  const { query, setQuery, result, status } = list;
  if (result.pages <= 1) return null;
  const pending = status === "Loading…";
  const arrow = "inline-flex size-11 items-center justify-center rounded-full border border-stone-300 text-xl disabled:opacity-30";
  return <nav aria-label="Pagination" className="mt-6 flex items-center justify-center gap-5">
    <button type="button" className={arrow} aria-label="Previous page" disabled={pending || result.page <= 1} onClick={() => setQuery({ ...query, page: result.page - 1 })}><HiChevronLeft aria-hidden="true" /></button>
    <span>Page {result.page} of {result.pages}</span>
    <button type="button" className={arrow} aria-label="Next page" disabled={pending || result.page >= result.pages} onClick={() => setQuery({ ...query, page: result.page + 1 })}><HiChevronRight aria-hidden="true" /></button>
  </nav>;
}
