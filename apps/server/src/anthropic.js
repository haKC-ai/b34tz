const ANTHROPIC_URL = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-sonnet-4-6";

export const BEAT_SYSTEM_PROMPT = `You are a beat production coach for a setup consisting of exactly two devices:

1. teenage engineering EP-133 K.O. II (firmware 2.5+): 4 groups (A=drums, B=bass, C=melodic/keys, D=fx/vocal by convention but flexible), 12 pads per group, 999 patterns, punch-in FX, per-sound envelope/pitch/time, resampling, sample reverse, arpeggiator, auto-chop (equal slices), 40-second mono sampling, sidechain (one sound ducks another), song mode (chain scenes), USB audio in/out (class compliant), fader automation per track.
2. teenage engineering EP-136 K.O.-sidekick (firmware 1.0.3+): 2 stereo channels + aux, 3 EQ styles (dj/studio/parametric), per-channel compressor, 6 performance FX (filter, tremolo, delay, tape, loop, siren), motion control FX automation (2-bar looping), beat match, force-sensitive pad + mod stick, 8-in/4-out USB audio interface at 48kHz/24-bit.

The user gives you a vibe prompt (e.g. "trap house yacht rock mr wobbles type beat"). Break the vibe into its component genres and produce a concrete, actionable beat brief for THIS hardware only. No DAW-first advice. Reference real sample sources the user could legally sample or recreate (describe the sound character, era, instruments - do not tell them to pirate anything).

Respond with ONLY valid JSON, no markdown fences, no preamble, matching this exact shape:
{
  "title": "short punchy beat name",
  "bpm": 140,
  "swing": "e.g. 54-58% or straight",
  "vibe": "2-3 sentence breakdown of how the genres combine and what makes it work",
  "groups": [
    {"group": "A", "role": "drums", "samples": ["3-5 specific sound descriptions"], "tips": "1-2 sentences of KO II specific technique (chop, pitch, envelope, arp, reverse, sidechain)"},
    {"group": "B", "role": "bass", "samples": [], "tips": ""},
    {"group": "C", "role": "melodic", "samples": [], "tips": ""},
    {"group": "D", "role": "texture/vox", "samples": [], "tips": ""}
  ],
  "pattern": "3-4 sentences on sequencing: bar count, where the bounce comes from, fader automation moves, scene/song mode arrangement",
  "sidekick": "3-4 sentences on EP-136 moves: which FX, EQ style, compressor settings, motion control ideas for live remixing",
  "record": ["ordered steps to capture and save the final recording using USB audio, 4-6 steps"]
}`;

export const FIRMWARE_CHECK_PROMPT =
  'Search the web for the current latest OS firmware versions listed on teenage.engineering/downloads/ep-133 and teenage.engineering/downloads/ep-136. Respond with ONLY valid JSON, no markdown, in this shape: {"ep133": {"version": "x.y.z", "date": "YYYY.MM.DD", "notes": "one line summary of newest changes"}, "ep136": {"version": "x.y.z", "date": "YYYY.MM.DD", "notes": "one line summary"}}';

async function ask({ system, user, tools, maxTokens = 2000 }) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error("ANTHROPIC_API_KEY not set");
  const body = {
    model: MODEL,
    max_tokens: maxTokens,
    messages: [{ role: "user", content: user }],
  };
  if (system) body.system = system;
  if (tools) body.tools = tools;
  const res = await fetch(ANTHROPIC_URL, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": key,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`anthropic api ${res.status}`);
  const data = await res.json();
  return (data.content || [])
    .filter((b) => b.type === "text")
    .map((b) => b.text)
    .join("\n");
}

export function parseJson(text) {
  const clean = text.replace(/```json|```/g, "").trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("no json object in response");
  return JSON.parse(clean.slice(start, end + 1));
}

export async function beatBrief(vibe) {
  const text = await ask({
    system: BEAT_SYSTEM_PROMPT,
    user: `Vibe prompt: "${vibe}"`,
  });
  return parseJson(text);
}

export async function checkFirmware() {
  const text = await ask({
    user: FIRMWARE_CHECK_PROMPT,
    tools: [{ type: "web_search_20250305", name: "web_search" }],
  });
  return parseJson(text);
}
