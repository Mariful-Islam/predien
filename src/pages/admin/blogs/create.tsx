import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/router";
import { useState, type FormEvent } from "react";
import { HiOutlineDocumentText, HiOutlineGlobeAlt } from "react-icons/hi";
import CategoryPicker from "@/components/admin/CategoryPicker";
import KeywordPicker from "@/components/admin/KeywordPicker";
import Spinner from "@/components/Spinner";
import { nodeText, parseDocument } from "@/lib/rich-text";
import AdminLayout from "../_layout";

const Editor = dynamic(() => import("@/components/SlateEditor"), {
  ssr: false,
  loading: () => <div className="p-5"><Spinner label="Loading editor…" /></div>,
});
const panel = "min-w-0 space-y-4 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6";
const input = "w-full rounded-lg border border-stone-300 px-3 py-2";

export default function Create() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [customSlug, setCustomSlug] = useState<string | null>(null);
  const [document, setDocument] = useState(() => parseDocument(null));
  const [topic, setTopic] = useState("");
  const [keywords, setKeywords] = useState<string[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const slug = customSlug ?? title.normalize("NFKD").toLowerCase()
    .replace(/[\u0300-\u036f]/g, "").trim().replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/[\s-]+/g, "-").replace(/^-|-$/g, "");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setError("");
    if (!document.some(node => nodeText(node).trim() || node.type === "image")) {
      setError("Add some article content before saving.");
      return;
    }

    setPending(true);
    try {
      const response = await fetch("/api/blogs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(), slug: slug.trim(), topic: topic || null, keywords,
          description: JSON.stringify(document),
          image: String(fields.get("image") || "").trim(),
          meta: {
            title: fields.get("metaTitle"),
            description: fields.get("metaDescription"),
            keywords: fields.get("metaKeywords"),
          },
        }),
      });
      if (!response.ok) throw new Error((await response.json()).message || "Could not save the article.");
      await router.push("/admin/blogs");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not save the article.");
    } finally {
      setPending(false);
    }
  }

  return <AdminLayout>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-2xl font-semibold">New article</h2>
      <Link href="/admin/blogs" className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium">All articles</Link>
    </div>
    <form onSubmit={submit} aria-busy={pending}>
      {error && <p role="alert" className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">{error}</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          <section className={panel}>
            <h3 className="flex items-center gap-2 text-lg font-semibold"><HiOutlineDocumentText aria-hidden="true" /> Article content</h3>
            <label className="grid gap-2 text-sm font-medium">Article title
              <input className={input} required value={title} onChange={event => setTitle(event.target.value)} />
            </label>
            <div className="space-y-2">
              <label className="grid gap-2 text-sm font-medium">URL slug
                <input className={input} required value={slug} onChange={event => setCustomSlug(event.target.value)} />
              </label>
              {customSlug !== null && <button type="button" className="text-sm underline" onClick={() => setCustomSlug(null)}>Generate from title</button>}
            </div>
            <label htmlFor="description" className="block text-sm font-medium">Description</label>
            <Editor value={document} onChange={setDocument} pageScroll />
          </section>
          <section className={panel}>
            <h3 className="flex items-center gap-2 text-lg font-semibold"><HiOutlineGlobeAlt aria-hidden="true" /> Search engine optimization</h3>
            <label className="grid gap-2 text-sm font-medium">Meta title<input className={input} name="metaTitle" /></label>
            <label className="grid gap-2 text-sm font-medium">Meta description<textarea className={input} name="metaDescription" rows={3} /></label>
            <label className="grid gap-2 text-sm font-medium">Meta keywords<input className={input} name="metaKeywords" /></label>
          </section>
        </div>
        <aside className="space-y-5">
          <section className={panel}>
            <h3 className="text-lg font-semibold">Publishing</h3>
            <button type="submit" disabled={pending} className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#455638] px-4 py-2.5 font-medium text-white disabled:opacity-60">
              {pending && <Spinner label="Saving article…" />}
              {pending ? "Saving…" : "Create article"}
            </button>
          </section>
          <section className={panel}>
            <h3 className="text-lg font-semibold">Classification</h3>
            <CategoryPicker value={topic} onChange={setTopic} />
            <KeywordPicker ids={keywords} onChange={setKeywords} />
          </section>
          <section className={panel}>
            <h3 className="text-lg font-semibold">Cover image</h3>
            <label className="grid gap-2 text-sm font-medium">Image URL<input className={input} name="image" placeholder="https://…" /></label>
          </section>
        </aside>
      </div>
    </form>
  </AdminLayout>;
}
