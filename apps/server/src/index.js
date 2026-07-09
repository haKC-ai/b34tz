import path from "node:path";
import Fastify from "fastify";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import { beatBrief, checkFirmware } from "./anthropic.js";
import { ROOT, hydrate, removeFile, saveFile, syncEnabled } from "./gitstore.js";
import { crateFileName, resolveCrateFile } from "./cratename.js";

const CRATE_DIR = path.join(ROOT, "crate");
const FIRMWARE_PATH = "data/firmware.json";

const app = Fastify({ logger: { level: "info" } });
await app.register(rateLimit, { global: false });

const state = await hydrate();
const firmware = state.firmware;
let crate = state.crate;

const limited = {
  config: { rateLimit: { max: 10, timeWindow: "1 minute" } },
};

async function retryOnce(fn) {
  try {
    return await fn();
  } catch {
    return await fn();
  }
}

async function persistFirmware(log, message) {
  const ok = await saveFile(
    FIRMWARE_PATH,
    JSON.stringify(firmware, null, 2) + "\n",
    message
  );
  if (!ok && syncEnabled()) log.warn("github push failed for " + FIRMWARE_PATH);
}

const firmwareView = () => ({ ...firmware, sync: syncEnabled() });

app.post(
  "/api/brief",
  {
    ...limited,
    schema: {
      body: {
        type: "object",
        required: ["prompt"],
        additionalProperties: false,
        properties: { prompt: { type: "string", minLength: 1, maxLength: 500 } },
      },
    },
  },
  async (req, reply) => {
    const prompt = req.body.prompt.trim();
    if (!prompt) return reply.code(400).send({ error: "empty prompt" });
    try {
      return await retryOnce(() => beatBrief(prompt));
    } catch (err) {
      req.log.error("brief generation failed: " + err.message);
      return reply.code(502).send({ error: "generation failed" });
    }
  }
);

app.get("/api/firmware", async () => firmwareView());

app.post("/api/firmware/check", limited, async (req, reply) => {
  try {
    const parsed = await retryOnce(() => checkFirmware());
    for (const id of ["ep133", "ep136"]) {
      if (parsed[id]?.version) firmware.latest[id] = parsed[id];
    }
    firmware.checkedAt = new Date().toISOString().replace("T", " ").slice(0, 16);
    const summary = `ep133 ${firmware.latest.ep133.version} / ep136 ${firmware.latest.ep136.version}`;
    await persistFirmware(req.log, `data: firmware check ${summary}`);
    return firmwareView();
  } catch (err) {
    req.log.error("firmware check failed: " + err.message);
    return reply.code(502).send({ error: "check failed" });
  }
});

app.put(
  "/api/firmware/installed",
  {
    schema: {
      body: {
        type: "object",
        additionalProperties: false,
        properties: {
          ep133: { type: "string", maxLength: 20 },
          ep136: { type: "string", maxLength: 20 },
        },
      },
    },
  },
  async (req) => {
    const changes = [];
    for (const id of ["ep133", "ep136"]) {
      if (req.body[id] === undefined) continue;
      const v = req.body[id].trim();
      if (v) firmware.installed[id] = v;
      else delete firmware.installed[id];
      changes.push(`${id} ${v || "unset"}`);
    }
    if (changes.length) {
      await persistFirmware(req.log, `data: installed ${changes.join(", ")}`);
    }
    return firmwareView();
  }
);

app.get("/api/crate", async () => crate);

app.post(
  "/api/crate",
  {
    schema: {
      body: {
        type: "object",
        required: ["prompt", "brief"],
        properties: {
          prompt: { type: "string", maxLength: 500 },
          brief: {
            type: "object",
            required: ["title"],
            properties: { title: { type: "string", minLength: 1 } },
          },
        },
      },
    },
  },
  async (req) => {
    const { prompt, brief } = req.body;
    const file = crateFileName(new Date(), brief.title);
    const entry = { prompt, brief, at: new Date().toISOString().slice(0, 10) };
    const ok = await saveFile(
      `crate/${file}`,
      JSON.stringify(entry, null, 2) + "\n",
      `crate: add ${brief.title}`
    );
    if (!ok && syncEnabled()) req.log.warn("github push failed for crate/" + file);
    crate = [{ file, ...entry }, ...crate.filter((c) => c.file !== file)];
    return { file, ...entry };
  }
);

app.delete("/api/crate/:file", async (req, reply) => {
  const name = req.params.file;
  if (!resolveCrateFile(CRATE_DIR, name)) {
    return reply.code(400).send({ error: "bad filename" });
  }
  await removeFile(`crate/${name}`, `crate: remove ${name}`);
  crate = crate.filter((c) => c.file !== name);
  return { ok: true };
});

if (process.env.NODE_ENV === "production") {
  await app.register(fastifyStatic, { root: path.join(ROOT, "apps/web/dist") });
}

const port = Number(process.env.PORT || 3434);
await app.listen({ port, host: "0.0.0.0" });
