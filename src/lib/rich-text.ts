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
  return typeof node?.text === "string" ? node.text : Array.isArray(node?.children) ? node.children.map(nodeText).join("") : "";
}

export function prepareArticle(nodes: any[], title?: string) {
  const headings: { id: string; text: string; level: number }[] = [];
  const normalize = (text: string) => text.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  const usedHeadings = new Set(title ? [normalize(title)] : []);
  const usedIds = new Set<string>();
  const linkTargets = new Map<string, Set<string>>();
  const visit = (node: any): any => {
    if (!node || typeof node !== "object") return node;
    const level = ["heading-one", "heading-two", "heading-three"].indexOf(node.type) + 1;
    const children = Array.isArray(node.children) ? node.children.map(visit).flat() : undefined;
    const text = nodeText(node).trim();
    const normalized = normalize(text);
    if (level && normalized) {
      if (usedHeadings.has(normalized)) {
        return normalized === normalize(title || "") ? [] : { type: "paragraph", children };
      }
      usedHeadings.add(normalized);
      const base = text.normalize("NFKD").toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, "").trim().replace(/\s+/g, "-") || "section";
      let id = base;
      for (let suffix = 2; usedIds.has(id); suffix++) id = `${base}-${suffix}`;
      usedIds.add(id);
      headings.push({ id, text, level });
      return { ...node, children, id };
    }
    if (node.type === "link" && normalized) {
      const url = safeContentUrl(node.url);
      if (!url) return children || [];
      const targets = linkTargets.get(normalized) || new Set<string>();
      if (targets.has(url)) return children || [];
      const showDestination = targets.size > 0;
      targets.add(url);
      linkTargets.set(normalized, targets);
      if (showDestination) {
        const destination = /^https?:/i.test(url) ? url.replace(/^https?:\/\//i, "").replace(/\/$/, "") : url;
        return { ...node, children: [...(children || []), { text: ` (${destination})` }] };
      }
    }
    return { ...node, ...(children ? { children } : {}) };
  };
  const document = nodes.map(visit).flat();
  return { document, headings };
}

export function safeContentUrl(value: unknown, image = false): string {
  if (typeof value !== "string") return "";
  const url = value.trim();
  if (/^https?:\/\//i.test(url) || /^\/(?!\/)/.test(url)) return url;
  if (!image && (/^mailto:/i.test(url) || /^#[\w-]+$/.test(url))) return url;
  return "";
}
