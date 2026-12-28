import { useEffect, useState } from "react";
import CreatableSelect from "react-select/creatable";

type Option = { value: string; label: string };
const option = (item: { _id: string; name: string }): Option => ({ value: item._id, label: item.name });

export default function KeywordPicker({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<Option[]>([]);
  const [labels, setLabels] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const selected = ids.join(",");

  useEffect(() => {
    if (!selected) return;
    const controller = new AbortController();
    fetch(`/api/keywords?ids=${encodeURIComponent(selected)}`, { signal: controller.signal })
      .then(async res => {
        if (!res.ok) return;
        const { data } = await res.json();
        if (!controller.signal.aborted) setLabels(previous => ({ ...previous, ...Object.fromEntries(data.map((item: any) => [item._id, item.name])) }));
      }).catch(() => {});
    return () => controller.abort();
  }, [selected]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/keywords?limit=12&search=${encodeURIComponent(search)}`, { signal: controller.signal });
        if (!res.ok) throw new Error("Unable to search keywords");
        const { data } = await res.json();
        if (!controller.signal.aborted) { setOptions(data.map(option)); setError(""); }
      } catch (error) {
        if (!controller.signal.aborted) setError((error as Error).message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [search]);

  async function create(input: string) {
    setSaving(true);
    setError("");
    try {
      const name = input.trim();
      const res = await fetch("/api/keywords", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, inline: true }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.message);
      const item = option(result.data);
      setLabels(previous => ({ ...previous, [item.value]: item.label }));
      onChange([...new Set([...ids, item.value])]);
      setSearch("");
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return <div>
    <label htmlFor="blog-keywords" className="text-sm font-medium">Keywords</label>
    <CreatableSelect
      inputId="blog-keywords"
      className="text-slate-950"
      isMulti
      isDisabled={saving}
      isLoading={loading || saving}
      inputValue={search}
      onInputChange={setSearch}
      options={options}
      value={ids.map(value => ({ value, label: labels[value] || value }))}
      onChange={items => {
        setLabels(previous => ({ ...previous, ...Object.fromEntries(items.map(item => [item.value, item.label])) }));
        onChange(items.map(item => item.value));
      }}
      onCreateOption={create}
      formatCreateLabel={value => `Add “${value.trim()}”`}
      placeholder="Search or add a keyword"
    />
    {error && <p role="alert" className="mt-1 text-sm text-red-600">{error}</p>}
  </div>;
}
