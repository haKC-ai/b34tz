import path from "node:path";

export const CRATE_FILE_RE = /^[a-z0-9-]+\.json$/;

export function slugify(title) {
  let s = String(title)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  s = s.slice(0, 60).replace(/-+$/, "");
  return s || "untitled";
}

export function crateFileName(date, title) {
  const ymd =
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
  return `${ymd}-${slugify(title)}.json`;
}

// Returns the absolute path if `name` is a safe crate filename resolving
// strictly inside `dir`, otherwise null.
export function resolveCrateFile(dir, name) {
  if (typeof name !== "string" || !CRATE_FILE_RE.test(name)) return null;
  const base = path.resolve(dir);
  const abs = path.resolve(base, name);
  if (!abs.startsWith(base + path.sep)) return null;
  return abs;
}
