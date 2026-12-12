/** Shared document parsing and heading IDs for the editor and public article. */
export function parseDocument(value: unknown): any[] {
  if (Array.isArray(value) && value.length) return value;
  if (typeof value === "string" && value.trim()) {
    try {
      const parsed = JSON.parse(value);
      if (Array.isArray(parsed) && parsed.length) return parsed;
    } catch { /* Older plain-text descriptions remain editable. */ }
    return value.split(/\n\s*\n/).map(text => ({ type: "paragraph", children: [{ text }] }));
  }
  return [{ type: "paragraph", children: [{ text: "" }] }];
}

export function nodeText(node: any): string {
  return typeof node?.text === "string" ? node.text : (node?.children || []).map(nodeText).join("");
}

export function prepareArticle(nodes: any[]) {
  const headings: { id: string; text: string; level: number }[] = [];
  const visit = (node: any): any => {
    const level = ["heading-one", "heading-two", "heading-three"].indexOf(node.type) + 1;
    const children = node.children?.map(visit);
    if (level && nodeText(node).trim()) {
      const text = nodeText(node).trim();
      const slug = text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-");
      const id = `${slug || "section"}-${headings.length + 1}`;
      headings.push({ id, text, level });
      return { ...node, children, id };
    }
    return { ...node, ...(children ? { children } : {}) };
  };
  const document = nodes.map(visit);
  return { document, headings };
}

export function safeContentUrl(value: unknown, image = false): string {
  if (typeof value !== "string") return "";
  const url = value.trim();
  if (/^https?:\/\//i.test(url) || /^\/(?!\/)/.test(url)) return url;
  if (!image && (/^mailto:/i.test(url) || /^#[\w-]+$/.test(url))) return url;
  return "";
}
