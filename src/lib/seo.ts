export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://predien.vercel.app").replace(/\/$/, "");
// Escape HTML delimiters so user-authored metadata cannot end a JSON-LD script.
export function jsonLd(value: unknown) { return JSON.stringify(value).replace(/</g, "\\u003c"); }
export function excerptFromContent(content: string = "") {
  const text = (node: any): string => typeof node?.text === "string" ? node.text : Array.isArray(node?.children) ? node.children.map(text).join(" ") : "";
  let value = content;
  try { const nodes = JSON.parse(content); if (Array.isArray(nodes)) value = nodes.map(text).join(" "); } catch { /* HTML or plain text */ }
  return value.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
}
