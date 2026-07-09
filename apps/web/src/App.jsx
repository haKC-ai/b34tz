import { useState, useEffect } from "react";

// -------------------------------------------------------------------
// b34tz - firmware tracker + beat brief generator
// for teenage engineering EP-133 K.O. II and EP-136 K.O.-sidekick
// -------------------------------------------------------------------

const FONT_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
`;

// Known-latest firmware, shown until the server responds
const SEED_LATEST = {
  ep133: { version: "2.5.1", date: "2026.07.03", notes: "fix: crash when cropping long samples, GROUP+PAD shortcut in TEMPO. 2.5 added USB audio in/out, reverse, arpeggiator, 40s mono recording, auto-chop." },
  ep136: { version: "1.0.3", date: "2026.06.01", notes: "usb midi clock out option, close fx screen with fx button, bug fixes." },
};

const DEVICES = [
  { id: "ep133", name: "EP-133 K.O. II", sub: "sampler composer" },
  { id: "ep136", name: "EP-136 K.O.-sidekick", sub: "mixer / fx / interface" },
];

async function api(path, opts) {
  const init = opts
    ? {
        ...opts,
        headers: { "content-type": "application/json", ...(opts.headers || {}) },
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      }
    : undefined;
  const res = await fetch(path, init);
  if (!res.ok) throw new Error(`api ${res.status}`);
  return res.json();
}

// -------------------------------------------------------------------

const S = {
  page: {
    minHeight: "100vh",
    background: "#1B1C1E",
    color: "#E8E6E1",
    fontFamily: "'Space Grotesk', system-ui, sans-serif",
    padding: "0 0 64px 0",
  },
  wrap: { maxWidth: 880, margin: "0 auto", padding: "0 20px" },
  mono: { fontFamily: "'IBM Plex Mono', monospace" },
  panel: {
    background: "#26282B",
    border: "1px solid #37393D",
    borderRadius: 10,
    padding: 20,
  },
  lcd: {
    background: "#B9BEA9",
    color: "#22241C",
    borderRadius: 6,
    padding: "10px 14px",
    fontFamily: "'IBM Plex Mono', monospace",
    fontWeight: 600,
    letterSpacing: "0.04em",
    boxShadow: "inset 0 2px 6px rgba(0,0,0,0.35)",
  },
  orange: "#FF4D00",
  label: {
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 11,
    letterSpacing: "0.14em",
    textTransform: "lowercase",
    color: "#8D8F93",
  },
  btn: {
    background: "#FF4D00",
    color: "#161616",
    border: "none",
    borderRadius: 6,
    padding: "10px 18px",
    fontFamily: "'IBM Plex Mono', monospace",
    fontWeight: 600,
    fontSize: 13,
    letterSpacing: "0.06em",
    cursor: "pointer",
  },
  btnGhost: {
    background: "transparent",
    color: "#E8E6E1",
    border: "1px solid #4A4C50",
    borderRadius: 6,
    padding: "9px 16px",
    fontFamily: "'IBM Plex Mono', monospace",
    fontSize: 12,
    letterSpacing: "0.06em",
    cursor: "pointer",
  },
  input: {
    width: "100%",
    boxSizing: "border-box",
    background: "#1B1C1E",
    border: "1px solid #4A4C50",
    borderRadius: 6,
    color: "#E8E6E1",
    padding: "12px 14px",
    fontFamily: "'Space Grotesk', sans-serif",
    fontSize: 15,
    outline: "none",
  },
};

function cmpVer(a, b) {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

function DeviceCard({ dev, latest, installed, onSetInstalled }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(installed || "");
  const upToDate = installed && cmpVer(installed, latest.version) >= 0;

  return (
    <div style={{ ...S.panel, flex: 1, minWidth: 280 }}>
      <div style={S.label}>{dev.sub}</div>
      <div style={{ fontSize: 20, fontWeight: 700, margin: "4px 0 14px" }}>{dev.name}</div>
      <div style={{ ...S.lcd, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <span style={{ fontSize: 12 }}>latest os</span>
        <span style={{ fontSize: 18 }}>{latest.version}</span>
      </div>
      <div style={{ ...S.label, marginTop: 8 }}>released {latest.date}</div>
      <div style={{ fontSize: 13, color: "#B9BBBF", marginTop: 8, lineHeight: 1.5 }}>{latest.notes}</div>

      <div style={{ marginTop: 16, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        {editing ? (
          <>
            <input
              style={{ ...S.input, width: 110, padding: "8px 10px", fontFamily: "'IBM Plex Mono', monospace" }}
              value={val}
              placeholder="e.g. 2.5.0"
              onChange={(e) => setVal(e.target.value)}
            />
            <button
              style={S.btnGhost}
              onClick={() => {
                onSetInstalled(val.trim());
                setEditing(false);
              }}
            >
              save
            </button>
          </>
        ) : (
          <>
            <span style={{ ...S.mono, fontSize: 13, color: "#B9BBBF" }}>
              installed: {installed || "not set"}
            </span>
            <button style={S.btnGhost} onClick={() => { setVal(installed || ""); setEditing(true); }}>
              edit
            </button>
          </>
        )}
      </div>

      <div style={{ marginTop: 14 }}>
        {installed ? (
          upToDate ? (
            <span style={{ ...S.mono, fontSize: 12, color: "#7BC96F" }}>● up to date</span>
          ) : (
            <span style={{ ...S.mono, fontSize: 12, color: S.orange }}>
              ● behind ({installed} → {latest.version})
            </span>
          )
        ) : (
          <span style={{ ...S.mono, fontSize: 12, color: "#8D8F93" }}>○ set your installed version</span>
        )}
      </div>
    </div>
  );
}

function BeatSheet({ brief }) {
  return (
    <div style={{ ...S.panel, marginTop: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{brief.title}</div>
        <div style={{ ...S.lcd, fontSize: 14 }}>
          {brief.bpm} bpm / swing {brief.swing}
        </div>
      </div>
      <p style={{ color: "#B9BBBF", lineHeight: 1.6, fontSize: 14 }}>{brief.vibe}</p>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 12, marginTop: 8 }}>
        {brief.groups.map((g) => (
          <div key={g.group} style={{ background: "#1B1C1E", border: "1px solid #37393D", borderRadius: 8, padding: 14 }}>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <span
                style={{
                  ...S.mono,
                  background: S.orange,
                  color: "#161616",
                  borderRadius: 4,
                  fontWeight: 600,
                  fontSize: 12,
                  padding: "2px 8px",
                }}
              >
                {g.group}
              </span>
              <span style={{ ...S.label, color: "#B9BBBF" }}>{g.role}</span>
            </div>
            <ul style={{ margin: "10px 0 8px", paddingLeft: 18, fontSize: 13, lineHeight: 1.6, color: "#E8E6E1" }}>
              {g.samples.map((s, i) => (
                <li key={i}>{s}</li>
              ))}
            </ul>
            <div style={{ fontSize: 12, color: "#8D8F93", lineHeight: 1.5 }}>{g.tips}</div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: 16 }}>
        <div style={S.label}>sequencing</div>
        <p style={{ fontSize: 14, lineHeight: 1.6, color: "#E8E6E1", marginTop: 6 }}>{brief.pattern}</p>
      </div>
      <div>
        <div style={S.label}>sidekick moves</div>
        <p style={{ fontSize: 14, lineHeight: 1.6, color: "#E8E6E1", marginTop: 6 }}>{brief.sidekick}</p>
      </div>
      <div>
        <div style={S.label}>record + save it</div>
        <ol style={{ paddingLeft: 20, fontSize: 14, lineHeight: 1.7, marginTop: 6 }}>
          {brief.record.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ol>
      </div>
    </div>
  );
}

export default function App() {
  const [installed, setInstalled] = useState({});
  const [latest, setLatest] = useState(SEED_LATEST);
  const [checkedAt, setCheckedAt] = useState(null);
  const [checking, setChecking] = useState(false);
  const [checkErr, setCheckErr] = useState(null);
  const [sync, setSync] = useState(true);

  const [prompt, setPrompt] = useState("");
  const [cooking, setCooking] = useState(false);
  const [brief, setBrief] = useState(null);
  const [briefErr, setBriefErr] = useState(null);
  const [saved, setSaved] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const fw = await api("/api/firmware");
        if (fw.latest) setLatest(fw.latest);
        if (fw.installed) setInstalled(fw.installed);
        if (fw.checkedAt) setCheckedAt(fw.checkedAt);
        setSync(Boolean(fw.sync));
      } catch {
        // server unreachable, keep seed values
      }
      try {
        setSaved(await api("/api/crate"));
      } catch {
        // crate stays empty
      }
    })();
  }, []);

  const applyFirmware = (fw) => {
    if (fw.latest) setLatest(fw.latest);
    if (fw.installed) setInstalled(fw.installed);
    if (fw.checkedAt) setCheckedAt(fw.checkedAt);
    setSync(Boolean(fw.sync));
  };

  const setInstalledFor = (id, v) => {
    setInstalled((s) => ({ ...s, [id]: v }));
    api("/api/firmware/installed", { method: "PUT", body: { [id]: v } })
      .then(applyFirmware)
      .catch(() => {
        // offline, local state keeps the value for this session
      });
  };

  const checkUpdates = async () => {
    setChecking(true);
    setCheckErr(null);
    try {
      applyFirmware(await api("/api/firmware/check", { method: "POST", body: {} }));
    } catch {
      setCheckErr("check failed, showing last known versions");
    }
    setChecking(false);
  };

  const cook = async () => {
    if (!prompt.trim()) return;
    setCooking(true);
    setBriefErr(null);
    setBrief(null);
    try {
      setBrief(await api("/api/brief", { method: "POST", body: { prompt: prompt.trim() } }));
    } catch {
      setBriefErr("generation failed, hit cook again");
    }
    setCooking(false);
  };

  const saveBrief = async () => {
    if (!brief) return;
    try {
      const entry = await api("/api/crate", { method: "POST", body: { prompt, brief } });
      setSaved((s) => [entry, ...s.filter((x) => x.file !== entry.file)]);
    } catch {
      // save failed, brief stays on screen
    }
  };

  const deleteSaved = async (file) => {
    try {
      await api(`/api/crate/${file}`, { method: "DELETE" });
      setSaved((arr) => arr.filter((x) => x.file !== file));
    } catch {
      // delete failed, keep the entry listed
    }
  };

  return (
    <div style={S.page}>
      <style>{FONT_CSS}</style>

      <header style={{ borderBottom: `2px solid ${S.orange}`, background: "#161719" }}>
        <div style={{ ...S.wrap, padding: "28px 20px 22px", display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <img src="/haKCai_logo_magma.png" alt="haKC.ai" style={{ height: 40, display: "block" }} />
            <div>
              <div style={S.label}>b34tz</div>
              <div style={{ fontSize: 30, fontWeight: 700, letterSpacing: "-0.02em" }}>
                K.O. <span style={{ color: S.orange }}>companion</span>
              </div>
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            {!sync && (
              <span style={{ ...S.mono, fontSize: 11, color: S.orange, border: `1px solid ${S.orange}`, borderRadius: 4, padding: "4px 8px", letterSpacing: "0.08em" }}>
                repo sync off
              </span>
            )}
            <div style={{ ...S.lcd, fontSize: 12 }}>133 + 136</div>
          </div>
        </div>
      </header>

      <main style={{ ...S.wrap, marginTop: 28 }}>
        {/* firmware */}
        <section>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12, flexWrap: "wrap", gap: 10 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, letterSpacing: "0.02em" }}>firmware</h2>
            <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
              {checkedAt && <span style={{ ...S.label }}>checked {checkedAt}</span>}
              <button style={S.btnGhost} onClick={checkUpdates} disabled={checking}>
                {checking ? "checking..." : "check for updates"}
              </button>
            </div>
          </div>
          {checkErr && <div style={{ ...S.mono, fontSize: 12, color: S.orange, marginBottom: 10 }}>{checkErr}</div>}
          <div style={{ display: "flex", gap: 16, flexWrap: "wrap" }}>
            {DEVICES.map((d) => (
              <DeviceCard
                key={d.id}
                dev={d}
                latest={latest[d.id]}
                installed={installed[d.id]}
                onSetInstalled={(v) => setInstalledFor(d.id, v)}
              />
            ))}
          </div>
          <div style={{ ...S.mono, fontSize: 12, color: "#8D8F93", marginTop: 12 }}>
            update both devices over usb-c at{" "}
            <a href="https://teenage.engineering/apps/update" target="_blank" rel="noreferrer" style={{ color: S.orange }}>
              teenage.engineering/apps/update
            </a>{" "}
            (chrome/edge, web midi). back up projects with the EP sample tool first.
          </div>
        </section>

        {/* beat brief */}
        <section style={{ marginTop: 40 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 4px" }}>beat brief</h2>
          <div style={{ ...S.label, marginBottom: 12 }}>describe the vibe, get a build plan for the ko ii + sidekick</div>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              style={{ ...S.input, flex: 1, minWidth: 240 }}
              value={prompt}
              placeholder='trap house yacht rock mr wobbles type beat'
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && cook()}
            />
            <button style={S.btn} onClick={cook} disabled={cooking}>
              {cooking ? "cooking..." : "cook"}
            </button>
          </div>
          {briefErr && <div style={{ ...S.mono, fontSize: 12, color: S.orange, marginTop: 10 }}>{briefErr}</div>}
          {brief && (
            <>
              <BeatSheet brief={brief} />
              <div style={{ marginTop: 12 }}>
                <button style={S.btnGhost} onClick={saveBrief}>save this brief</button>
              </div>
            </>
          )}
        </section>

        {/* saved */}
        {saved.length > 0 && (
          <section style={{ marginTop: 40 }}>
            <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 12px" }}>crate ({saved.length})</h2>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {saved.map((s) => (
                <div
                  key={s.file}
                  style={{ ...S.panel, padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, cursor: "pointer" }}
                  onClick={() => { setBrief(s.brief); setPrompt(s.prompt); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: 14 }}>{s.brief.title}</div>
                    <div style={{ ...S.mono, fontSize: 12, color: "#8D8F93" }}>"{s.prompt}" / {s.brief.bpm} bpm / {s.at}</div>
                  </div>
                  <button
                    style={{ ...S.btnGhost, padding: "5px 10px", fontSize: 11 }}
                    onClick={(e) => { e.stopPropagation(); deleteSaved(s.file); }}
                  >
                    delete
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* recording reference */}
        <section style={{ marginTop: 40 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, margin: "0 0 12px" }}>capture routes</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 12 }}>
            <div style={S.panel}>
              <div style={{ ...S.label, color: S.orange }}>route 1 / cleanest</div>
              <div style={{ fontWeight: 600, margin: "6px 0" }}>sidekick as interface</div>
              <p style={{ fontSize: 13, color: "#B9BBBF", lineHeight: 1.6, margin: 0 }}>
                KO II output into sidekick ch1 over 3.5mm, sidekick usb-c to computer. It shows up as an 8-in/4-out interface at 48k/24-bit, so you record the main mix (fx and all) straight into your DAW while the cue out feeds headphones.
              </p>
            </div>
            <div style={S.panel}>
              <div style={{ ...S.label, color: S.orange }}>route 2 / no mixer</div>
              <div style={{ fontWeight: 600, margin: "6px 0" }}>ko ii usb audio (fw 2.5+)</div>
              <p style={{ fontSize: 13, color: "#B9BBBF", lineHeight: 1.6, margin: 0 }}>
                Plug the KO II straight into a phone or computer over usb-c and pick it as the input. Class compliant, works both directions, so you can also stream audio in from the phone as a sample source.
              </p>
            </div>
            <div style={S.panel}>
              <div style={{ ...S.label, color: S.orange }}>route 3 / backup</div>
              <div style={{ fontWeight: 600, margin: "6px 0" }}>ep sample tool</div>
              <p style={{ fontSize: 13, color: "#B9BBBF", lineHeight: 1.6, margin: 0 }}>
                Before any firmware update or big session, back up projects and sounds with the EP sample tool (desktop). Resample your final pattern to a pad first if you want the arrangement itself preserved as audio on-device.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
