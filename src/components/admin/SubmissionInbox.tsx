import { PAGE_SIZE } from "@/lib/list-page";
import { useEffect, useState } from 'react';
import AdminLayout from '@/pages/admin/_layout';
import { useSession } from 'next-auth/react';

type Submission = {
  id: string; name: string | null; email: string; phone: string; subject: string;
  message: string; jobTitle: string | null; jobSlug: string | null;
  resumeLink: string | null; portfolioLink: string | null; createdAt: string; status: string;
};
function SafeLink({ url, label }: { url: string | null; label: string }) {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">{label}</a>;
}
export default function SubmissionInbox({ kind }: { kind: 'contact' | 'application' }) {
  const { status } = useSession();
  const [items, setItems] = useState<Submission[]>([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState<string | null>(null);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    if (status !== 'authenticated') return;
    const controller = new AbortController();
    setLoading(true); setError('');
    fetch(`/api/admin/submissions?kind=${kind}&page=${page}&search=${encodeURIComponent(search)}&filter=${filter}`, { signal: controller.signal })
      .then(async response => { const data = await response.json(); if (!response.ok) throw new Error(data.message); return data; })
      .then(data => { setItems(data.items); setTotal(data.total);
        if (page > Math.max(1, Math.ceil(data.total / PAGE_SIZE))) setPage(Math.max(1, Math.ceil(data.total / PAGE_SIZE))); })
      .catch(error => { if (error.name !== 'AbortError') setError(error.message || 'Unable to load submissions'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [kind, page, status, refresh, search, filter]);
  async function update(id: string, value: string) {
    setSaving(id); setError('');
    try {
      const response = await fetch('/api/admin/submissions', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, status: value }) });
      if (!response.ok) throw new Error((await response.json()).message);
      setRefresh(value => value + 1);
    } catch (error) { setError(error instanceof Error ? error.message : 'Unable to update status'); }
    finally { setSaving(null); }
  }
  return <AdminLayout>
    <div className="mb-6 flex justify-between gap-4"><p className="text-sm text-stone-500">{total} {kind === 'application' ? 'job applications' : 'contact enquiries'}</p><button onClick={() => setRefresh(value => value + 1)} className="text-sm underline">Refresh</button></div>
    <div className="mb-6 flex flex-wrap gap-4">
      <input type="search" className="rounded border bg-transparent p-2" aria-label="Search submissions" placeholder="Search submissions" value={search} onChange={event => { setPage(1); setSearch(event.target.value); }} />
      <select className="rounded border bg-transparent p-2" aria-label="Filter by submission status" value={filter} onChange={event => { setPage(1); setFilter(event.target.value); }}>
        <option value="">All statuses</option><option value="new">New</option><option value="reviewed">Reviewed</option><option value="archived">Archived</option>
      </select>
    </div>
    {error && <p role="alert" className="mb-4 text-red-700">{error}</p>}
    {loading ? <p role="status">Loading submissions…</p> : !error && items.length === 0 ? <p className="rounded-xl border border-stone-200 bg-white p-8">No submissions yet.</p> : <div className="space-y-5">{items.map(item => <article key={item.id} className="rounded-xl border border-stone-200 bg-white p-6">
      <div className="flex flex-wrap justify-between gap-4"><div><h2 className="text-lg font-medium">{item.subject}</h2><p className="mt-1 text-xs text-stone-500">{new Date(item.createdAt).toLocaleString()}</p></div><label className="text-sm">Status <select aria-label={`Status for ${item.name || item.email}`} value={item.status} disabled={saving === item.id} onChange={event => update(item.id, event.target.value)} className="ml-2 rounded border p-2">{['new', 'reviewed', 'archived'].map(value => <option key={value} value={value}>{value}</option>)}</select></label></div>
      <div className="my-4 space-y-1 text-sm">{item.name && <p>{item.name}</p>}<p><a className="underline" href={`mailto:${item.email}`}>{item.email}</a></p><p>{item.phone}</p>{item.jobSlug && <p>Job: {item.jobTitle} ({item.jobSlug})</p>}</div>
      <p className="whitespace-pre-wrap break-words text-sm leading-7">{item.message}</p><div className="mt-4 flex flex-wrap gap-5 text-sm"><SafeLink url={item.resumeLink} label="View CV / resume" /><SafeLink url={item.portfolioLink} label="View portfolio" /></div>
    </article>)}</div>}
    <div className="mt-6 flex items-center gap-4 text-sm"><button disabled={page === 1 || loading} onClick={() => setPage(page - 1)} className="rounded border px-3 py-2 disabled:opacity-40">Previous</button><span>Page {page} of {Math.max(1, Math.ceil(total / PAGE_SIZE))}</span><button disabled={page * PAGE_SIZE >= total || loading} onClick={() => setPage(page + 1)} className="rounded border px-3 py-2 disabled:opacity-40">Next</button></div>
  </AdminLayout>;
}
