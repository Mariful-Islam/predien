import { useEffect, useState } from "react";

type Report = {
  sources: { url: string; domain: string; ip?: string }[];
  backlinks: number;
  domains: number;
  ips: number;
};

export default function BacklinkReport({ slug }: { slug: string }) {
  const [report, setReport] = useState<Report | null>(null);
  const [text, setText] = useState("");
  const [status, setStatus] = useState("Loading backlink report…");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const endpoint = `/api/admin/backlinks/${encodeURIComponent(slug)}`;
  const show = (data: Report) => {
    setReport(data);
    setText(data.sources.map(source => [source.url, source.domain, source.ip || ""].join("\t")).join("\n"));
  };

  useEffect(() => {
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal }).then(async res => {
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      if (!controller.signal.aborted) { show(data); setStatus(""); }
    }).catch(error => {
      if (!controller.signal.aborted) { setError(error.message); setStatus(""); }
    });
    return () => controller.abort();
  }, [endpoint]);

  async function save() {
    setSaving(true);
    setError("");
    setStatus("");
    try {
      const sources = text.split(/\r?\n/).filter(line => line.trim()).map(line => {
        const [url, domain, ip] = line.split("\t").map(value => value.trim());
        return { url, domain, ip };
      });
      const res = await fetch(endpoint, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sources }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      show(data);
      setStatus("Backlink report saved");
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return <section className="mt-10 space-y-3 border-t pt-6">
    <h2 className="text-xl font-semibold">Backlink report</h2>
    {report && <>
      <dl className="flex flex-wrap gap-6">
        <div><dt>Backlinks</dt><dd>{report.backlinks}</dd></div>
        <div><dt>Referring domains</dt><dd>{report.domains}</dd></div>
        <div><dt>Known referring IP addresses</dt><dd>{report.ips}</dd></div>
      </dl>
      <label className="grid gap-2">
        Referring pages
        <span className="text-sm text-slate-500">Paste one URL per line. You can include a referring domain and IP address in tab-separated columns. Saving replaces the report.</span>
        <textarea className="rounded border bg-transparent p-3 font-mono text-sm" rows={6} value={text} onChange={event => setText(event.target.value)} disabled={saving} />
      </label>
      <button className="rounded border px-4 py-2" type="button" disabled={saving} onClick={save}>{saving ? "Saving…" : "Save backlink report"}</button>
    </>}
    {status && <p role="status">{status}</p>}
    {error && <p role="alert" className="text-red-600">{error}</p>}
  </section>;
}
