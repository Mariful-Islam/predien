import { useTopicContext } from "@/context/TopicContext";

export default function CategoryPicker({ id, value, onChange, parent = false }: {
  id?: string; value: string; onChange: (value: string) => void; parent?: boolean;
}) {
  const { topics } = useTopicContext();
  const byId = new Map(topics.map(topic => [topic._id, topic]));
  const paths = topics.map(topic => {
    const path = [topic];
    const visited = new Set([topic._id]);
    let parentId = topic.parent;
    while (parentId && !visited.has(parentId) && byId.has(parentId)) {
      visited.add(parentId);
      const ancestor = byId.get(parentId);
      path.unshift(ancestor);
      parentId = ancestor.parent;
    }
    return { topic, path, label: path.map(item => item.name).join(" / ") };
  }).filter(({ path }) => !parent || (path.length < 3 && !path.some(item => item._id === id)))
    .sort((a, b) => a.label.localeCompare(b.label));
  return <label className="grid gap-2 text-sm font-medium">
    {parent ? "Parent category" : "Category"}
    <select className="rounded border bg-transparent p-2" value={value} onChange={event => onChange(event.target.value)}>
      <option value="">{parent ? "No parent (top-level category)" : "No category"}</option>
      {paths.map(({ topic, label }) => <option key={topic._id} value={topic._id}>{label}</option>)}
    </select>
  </label>;
}
