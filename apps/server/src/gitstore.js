import { mkdir, readFile, readdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CRATE_FILE_RE } from "./cratename.js";

export const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../.."
);

const API = "https://api.github.com";
const AUTHOR = { name: "Corian Kennedy", email: "cory@darkcode.ai" };

const repo = () => process.env.CRATE_REPO || "haKC-ai/b34tz";
const branch = () => process.env.CRATE_BRANCH || "main";
const token = () => process.env.GITHUB_TOKEN;

export const syncEnabled = () => Boolean(token());

// path in repo -> last known blob sha, needed for contents API updates
const shas = new Map();

const contentsUrl = (relPath) => `${API}/repos/${repo()}/contents/${relPath}`;

async function gh(method, url, body) {
  return fetch(url, {
    method,
    headers: {
      authorization: `Bearer ${token()}`,
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      ...(body ? { "content-type": "application/json" } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
}

async function remoteSha(relPath) {
  const res = await gh("GET", `${contentsUrl(relPath)}?ref=${branch()}`);
  if (!res.ok) return null;
  return (await res.json()).sha;
}

async function writeLocal(relPath, content) {
  const abs = path.join(ROOT, relPath);
  await mkdir(path.dirname(abs), { recursive: true });
  await writeFile(abs, content);
}

export async function saveFile(relPath, content, message) {
  await writeLocal(relPath, content);
  if (!syncEnabled()) return false;
  const payload = {
    message,
    branch: branch(),
    author: AUTHOR,
    committer: AUTHOR,
    content: Buffer.from(content).toString("base64"),
  };
  if (shas.has(relPath)) payload.sha = shas.get(relPath);
  let res = await gh("PUT", contentsUrl(relPath), payload);
  if (res.status === 409 || res.status === 422) {
    // stale or missing sha, refetch and retry once
    const sha = await remoteSha(relPath);
    if (sha) payload.sha = sha;
    else delete payload.sha;
    res = await gh("PUT", contentsUrl(relPath), payload);
  }
  if (!res.ok) return false;
  const data = await res.json();
  if (data.content?.sha) shas.set(relPath, data.content.sha);
  return true;
}

export async function removeFile(relPath, message) {
  await unlink(path.join(ROOT, relPath)).catch(() => {});
  if (!syncEnabled()) return false;
  const sha = shas.get(relPath) || (await remoteSha(relPath));
  if (!sha) return false;
  const res = await gh("DELETE", contentsUrl(relPath), {
    message,
    branch: branch(),
    sha,
    author: AUTHOR,
    committer: AUTHOR,
  });
  if (res.ok) shas.delete(relPath);
  return res.ok;
}

// Boot-time state load: GitHub contents API first, local files as fallback.
export async function hydrate() {
  const state = { firmware: null, crate: [] };
  if (syncEnabled()) {
    try {
      const fwRes = await gh(
        "GET",
        `${contentsUrl("data/firmware.json")}?ref=${branch()}`
      );
      if (fwRes.ok) {
        const meta = await fwRes.json();
        shas.set("data/firmware.json", meta.sha);
        const raw = Buffer.from(meta.content, "base64").toString("utf8");
        state.firmware = JSON.parse(raw);
        await writeLocal("data/firmware.json", raw);
      }
      const listRes = await gh("GET", `${contentsUrl("crate")}?ref=${branch()}`);
      if (listRes.ok) {
        const items = (await listRes.json()).filter(
          (i) => i.type === "file" && CRATE_FILE_RE.test(i.name)
        );
        for (const item of items) {
          const res = await gh(
            "GET",
            `${contentsUrl(`crate/${item.name}`)}?ref=${branch()}`
          );
          if (!res.ok) continue;
          const meta = await res.json();
          shas.set(`crate/${item.name}`, meta.sha);
          const raw = Buffer.from(meta.content, "base64").toString("utf8");
          state.crate.push({ file: item.name, ...JSON.parse(raw) });
          await writeLocal(`crate/${item.name}`, raw);
        }
      }
    } catch {
      // offline or api error, fall through to local files
    }
  }
  if (!state.firmware) {
    state.firmware = JSON.parse(
      await readFile(path.join(ROOT, "data/firmware.json"), "utf8")
    );
  }
  if (!state.crate.length) {
    const names = (await readdir(path.join(ROOT, "crate")).catch(() => []))
      .filter((n) => CRATE_FILE_RE.test(n));
    for (const name of names) {
      try {
        const raw = await readFile(path.join(ROOT, "crate", name), "utf8");
        state.crate.push({ file: name, ...JSON.parse(raw) });
      } catch {
        // skip unreadable entries
      }
    }
  }
  state.crate.sort((a, b) => (a.file < b.file ? 1 : -1));
  return state;
}
