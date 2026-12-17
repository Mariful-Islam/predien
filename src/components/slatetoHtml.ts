import type { Descendant } from "slate";
import { safeContentUrl } from "@/lib/rich-text";

function escapeHtml(value: unknown): string {
  return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}

export function slateToHtml(nodes: Descendant[]): string {
  return Array.isArray(nodes) ? nodes.map(serializeNode).join("") : "";
}

function serializeNode(node: any): string {
  if (!node || typeof node !== "object") return "";
  if (typeof node.text === "string") {
    let text = escapeHtml(node.text).replace(/\n/g, "<br />");
    if (node.bold) text = `<strong>${text}</strong>`;
    if (node.italic) text = `<em>${text}</em>`;
    if (node.underline) text = `<u>${text}</u>`;
    if (node.strikethrough) text = `<s>${text}</s>`;
    if (node.code) text = `<code class="rounded bg-slate-100 px-1 font-mono dark:bg-slate-800">${text}</code>`;
    return text;
  }
  const children = Array.isArray(node.children) ? node.children.map(serializeNode).join("") : "";
  const alignment = ["left", "center", "right", "justify"].includes(node.align) ? ` style="text-align:${node.align}"` : "";
  const heading = ["heading-one", "heading-two", "heading-three"].indexOf(node.type);
  if (heading >= 0) {
    // The page title is the only H1; article H1 blocks render as H2.
    const tag = heading === 2 ? "h3" : "h2";
    return `<${tag}${node.id ? ` id="${escapeHtml(node.id)}"` : ""}${alignment} class="${heading === 2 ? "text-xl" : "text-2xl"} font-semibold mt-8 mb-4 scroll-mt-32">${children}</${tag}>`;
  }
  switch (node.type) {
    case "table": return `<div class="my-6 overflow-x-auto"><table class="w-full border-collapse"><tbody>${children}</tbody></table></div>`;
    case "table-row": return `<tr>${children}</tr>`;
    case "table-cell": {
      const tag = node.header ? "th" : "td";
      const span = (value: unknown) => Math.min(100, Math.max(1, Math.floor(Number(value)) || 1));
      return `<${tag} colspan="${span(node.colSpan)}" rowspan="${span(node.rowSpan)}"${alignment} class="h-auto min-w-[100px] border border-stone-300 px-3 py-1.5 align-top leading-snug [&_p]:my-0 [&_p]:leading-snug${node.header ? " bg-stone-100 font-semibold" : ""}">${children}</${tag}>`;
    }
    case "paragraph": return `<p${alignment} class="mt-2 mb-6 leading-relaxed">${children}</p>`;
    case "block-quote": return `<blockquote${alignment} class="my-6 border-l-4 border-blue-500 pl-5 italic">${children}</blockquote>`;
    case "list-item": return `<li${alignment} class="my-2">${children}</li>`;
    case "bulleted-list": return `<ul class="list-disc pl-8 my-4">${children}</ul>`;
    case "numbered-list": return `<ol class="list-decimal pl-8 my-4">${children}</ol>`;
    case "link": {
      const url = safeContentUrl(node.url);
      return url ? `<a href="${escapeHtml(url)}" class="text-blue-600 underline underline-offset-2">${children}</a>` : children;
    }
    case "image": {
      const url = safeContentUrl(node.url, true);
      return url ? `<figure class="my-6"><img src="${escapeHtml(url)}" alt="${escapeHtml(node.alt || "")}" loading="lazy" decoding="async" class="max-w-full h-auto max-h-[500px] rounded-md object-contain" /></figure>` : "";
    }
    case "code-block": {
      const text = (n: any): string => typeof n.text === "string" ? n.text : (n.children || []).map(text).join("");
      const code = (node.children || []).map(text).join("\n");
      return `<pre class="my-6 overflow-auto rounded-lg bg-slate-950 p-5 text-sm text-slate-100"><code>${escapeHtml(code)}</code></pre>`;
    }
    default: return `<div${alignment}>${children}</div>`;
  }
}
