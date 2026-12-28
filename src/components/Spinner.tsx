export default function Spinner({ label = "Loading…" }: { label?: string }) {
  return <span role="status" className="inline-flex items-center gap-2">
    <span aria-hidden="true" className="size-5 shrink-0 rounded-full border-2 border-current border-r-transparent motion-safe:animate-spin" />
    <span className="sr-only">{label}</span>
  </span>;
}
