export const PAGE_SIZE = 12;

export function listQuery(query: Record<string, unknown>) {
  const text = (key: string) => typeof query[key] === "string" ? query[key].trim().slice(0, 200) : "";
  const requested = Number(text("page"));
  return {
    page: Number.isSafeInteger(requested) && requested > 0 ? Math.min(requested, 1_000_000) : 1,
    search: text("search"),
    order: text("order") === "asc" ? "asc" : "desc",
    filter: text("filter"),
  };
}
