import Project from "@/models/Project";

export async function loadServiceProjects(type) {
  const projects = await Project.list({ type }, { exclude: ["description"] });
  return JSON.parse(JSON.stringify(projects));
}
