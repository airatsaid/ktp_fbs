const STORAGE_KEY = "ktp-fbs-projects-v1";

function readProjects() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}"); }
  catch { return {}; }
}

export function saveProject(name, projectData) {
  const key = String(name || "").trim();
  if (!key) throw new Error("Укажите название проекта.");
  const projects = readProjects();
  projects[key] = { name: key, updatedAt: new Date().toISOString(), data: structuredClone(projectData) };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  return projects[key];
}

export function loadProject(name) {
  return readProjects()[name] || null;
}

export function listProjects() {
  return Object.values(readProjects()).sort((a,b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function deleteProject(name) {
  const projects = readProjects();
  if (!Object.prototype.hasOwnProperty.call(projects, name)) return false;
  delete projects[name];
  localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  return true;
}
