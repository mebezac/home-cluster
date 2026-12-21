// Desire Paths: every walk Frigate tracked, laid over the camera that saw it.
const WHO = {
  person: ["People", "#b7a6ff"],
  cat: ["Cats", "#ff5c9e"],
  dog: ["Dogs, not named", "#ffe27a"],
};
const DOGS = ["#ff8a3c", "#4fc9ff", "#7ee08b"];
const SOUND = { bark: "Barks", siren: "Sirens", car_alarm: "Car alarms", civil_defense_siren: "Storm sirens", smoke_detector: "Smoke detectors", yell: "Yells", shatter: "Breaking glass", fire_alarm: "Fire alarms" };
const CSS = `
:host{background:#fff;color:#111;font:400 17px/1.45 "Atlas Familjen",system-ui,sans-serif}
*{box-sizing:border-box}
.band{background:#000;color:#fff;display:flex;flex-wrap:wrap;align-items:center;gap:10px 28px;padding:14px clamp(16px,2.6vw,40px) 16px}
h1{font-weight:700;font-size:clamp(34px,4.2vw,58px);line-height:1;letter-spacing:-.03em;margin:0;flex:1 1 auto}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:left}
button:focus-visible,input:focus-visible{outline:3px solid #2f7d4f;outline-offset:2px}
.seg{display:flex}
.seg button{padding:10px 16px;min-height:44px;font-weight:600;border-bottom:4px solid #444}
.seg button[aria-pressed=true]{border-color:#fff}
.seg button:not([aria-pressed=true]){color:#c4c4c4}
main{display:grid;grid-template-columns:minmax(0,1fr) 340px;max-width:1720px}
.map{position:relative;background:#0c0e0d;min-width:0}
.map canvas{display:block;width:100%;touch-action:manipulation;cursor:crosshair}
.map .msg{position:absolute;left:20px;top:18px;color:#fff;font-weight:600}
.tip{position:absolute;pointer-events:none;background:#fff;color:#111;padding:7px 11px;font-weight:600;font-size:15px;line-height:1.25;transform:translate(-50%,calc(-100% - 16px));white-space:nowrap}
.tip[hidden]{display:none}
.heads{display:grid;grid-template-columns:repeat(4,1fr);background:#000;color:#fff}
.heads button{padding:12px 14px 14px clamp(14px,1.6vw,24px);border-top:6px solid #333;font-weight:700;font-size:18px;min-height:64px;line-height:1.2}
.heads button small{display:block;font-weight:400;font-size:14px;color:#c9c9c9}
.heads button[aria-pressed=true]{border-color:#5fbf85;background:#1c1f1d}
.side{padding:20px 24px 8px;border-left:1px solid #ddd}
h2{font-size:22px;font-weight:700;letter-spacing:-.01em;margin:0 0 8px}
.users button{display:grid;grid-template-columns:34px 1fr auto;gap:12px;width:100%;padding:10px 0;align-items:start;border-bottom:1px solid #ddd}
.users i{height:6px;border-radius:6px;margin-top:10px;background:var(--c);box-shadow:0 0 0 1.5px #0003}
.users b{display:block;font-weight:700;font-size:18px;line-height:1.25}
.users span{font-size:15px;color:#444;line-height:1.3;display:block}
.users em{font-style:normal;font-weight:700;font-size:22px;font-variant-numeric:tabular-nums}
.users [aria-pressed=false]{opacity:.42}
.users [aria-pressed=false] i{background:#aaa}
.clock{grid-column:1/-1;display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:end;padding:22px clamp(16px,2.6vw,40px) 8px}
.go{background:#2f7d4f;color:#fff;font-weight:700;padding:0 22px;min-height:52px;min-width:150px;margin-bottom:22px}
.dial{position:relative;min-width:0}
.dial canvas{display:block;width:100%;height:132px}
.dial input{position:absolute;inset:0;width:100%;height:100%;opacity:0;margin:0;cursor:ew-resize}
.dial:focus-within canvas{outline:3px solid #2f7d4f}
.more{grid-column:1/-1;display:grid;grid-template-columns:minmax(0,1fr) 340px;border-top:1px solid #ddd}
.log{padding:26px clamp(16px,2.6vw,40px) 48px;min-width:0}
.log p{margin:0 0 14px;max-width:62ch;color:#444}
.log canvas{display:block;width:100%}
.heard{padding:26px 24px 48px;border-left:1px solid #ddd}
.heard div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid #ddd}
.heard b{font-variant-numeric:tabular-nums}
.heard p{margin:0 0 8px;color:#444}
dialog{border:0;padding:0;max-width:min(1000px,94vw);background:#000;color:#fff;overflow:auto}
dialog::backdrop{background:#000c}
dialog img,dialog video{display:block;width:100%;min-height:200px;background:#111}
dialog footer{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:14px 18px}
dialog footer b{flex:1 1 200px}
dialog button{background:#fff;color:#000;font-weight:700;padding:0 18px;min-height:44px}
@media(max-width:1180px){main,.more{grid-template-columns:minmax(0,1fr)}.side,.heard{border-left:0}.heads{grid-template-columns:1fr 1fr}.clock{grid-template-columns:1fr;gap:12px}.go{margin:0}.dial{order:-1}h1{flex-basis:100%}}
`;
export function mount(root, k) {
  const { esc } = k;
  // Frigate cameras are the ones that count people.
  const cams = Object.keys(k.h.states).filter((id) => id.startsWith("camera.") && k.h.states[`sensor.${id.slice(7)}_person_count`]).map((id) => id.slice(7));
  let cam = cams.includes("garage") ? "garage" : cams[0], days = 7, events = [], off = new Set(), hour = null, play = false, hot = null, still = {}, aspect = 9 / 16, users = [], token = 0;
  const label = (c) => c.replaceAll("_", " ").replace(/^\w/, (x) => x.toUpperCase());
  root.innerHTML = `<style>${CSS}</style><div class="band"><h1>Desire Paths</h1><div class="seg" role="group" aria-label="Period">${[[1, "24 hours"], [7, "7 days"], [30, "30 days"]].map(([d, t]) => `<button data-days="${d}" aria-pressed="${d === days}">${t}</button>`).join("")}</div></div>
<main><div><div class="map"><canvas></canvas><div class="msg">Loading walks</div><div class="tip" hidden></div></div><div class="heads">${cams.map((c) => `<button data-cam="${c}" aria-pressed="${c === cam}">${esc(label(c))}<small>&nbsp;</small></button>`).join("")}</div></div>
<div class="side"><h2>Who made them</h2><div class="users"></div></div>
<div class="clock"><button class="go">Walk the day</button><div class="dial"><canvas></canvas><input type="range" min="0" max="24" step="0.05" value="24" aria-label="Hour of the day"></div></div>
<div class="more"><div class="log"><h2>Daily rounds</h2><p>One line for each day, midnight to midnight. Each mark is one sighting, on any camera. Select one to see it.</p><canvas></canvas></div><div class="heard"><h2>Heard, not seen</h2><p></p><section></section></div></div></main>
<dialog aria-label="Sighting"><div class="pic"></div><footer><b></b><button class="clip">Play clip</button><button class="shut">Close</button></footer></dialog>`;
  const $ = (s) => root.querySelector(s);
  const mc = $(".map canvas"), dc = $(".dial canvas"), lc = $(".log canvas"), tip = $(".tip"), input = $(".dial input"), dlg = $("dialog");
  let W = 800, H = 450, base = null, ground = null, bars = null, tracks = [], logHits = [];

  const kind = (e) => (e.label === "dog" && e.sub_label ? `dog:${e.sub_label}` : e.label);
  const color = (u) => users.find((x) => x.id === u)?.color || "#fff";
  const shown = (u) => !off.has(u);

  async function load() {
    const my = ++token;
    $(".msg").textContent = "Loading walks"; $(".msg").hidden = false;
    try {
      let raw = await k.ws({ type: "frigate/events/get", instance_id: "frigate", after: Math.floor((Date.now() - days * k.DAY) / 1000), limit: 12000 });
      if (typeof raw === "string") raw = JSON.parse(raw);
      if (my !== token) return;
      events = raw.map((e) => {
        const t = e.start_time * 1000, l = k.local(t);
        return { id: e.id, cam: e.camera, who: kind(e), label: e.label, t, end: (e.end_time || Date.now() / 1000) * 1000, day: l.key, f: l.frac, clip: e.has_clip, path: (e.data?.path_data || []).map((p) => [p[0][0], p[0][1], p[1] * 1000]) };
      });
      const names = [...new Set(events.map((e) => e.who).filter((w) => w.startsWith("dog:")))].sort((a, b) => a.localeCompare(b));
      users = [...names.map((id, i) => ({ id, name: id.slice(4), color: DOGS[i % 3] })), ...["dog", "cat", "person"].map((id) => ({ id, name: WHO[id][0], color: WHO[id][1] }))];
      $(".msg").hidden = true;
      all();
    } catch (err) {
      $(".msg").textContent = `Frigate did not answer (${err.message}). Check the Frigate integration, then reload.`;
    }
  }
  const mode = (rows) => {
    const n = Array(24).fill(0);
    rows.forEach((e) => n[Math.floor(e.f)]++);
    return n.indexOf(Math.max(...n));
  };
  const h12 = (h) => `${h % 12 || 12} ${h % 24 < 12 ? "AM" : "PM"}`;
  function all() {
    $(".users").innerHTML = users.map((u) => {
      const mine = events.filter((e) => e.who === u.id), here = mine.filter((e) => e.cam === cam);
      const last = mine.reduce((a, e) => (!a || e.t > a.t ? e : a), null);
      return `<button data-who="${esc(u.id)}" aria-pressed="${shown(u.id)}"><i style="--c:${u.color}"></i><div><b>${esc(u.name)}</b><span>${last ? `Most often around ${h12(mode(mine))}. Last seen ${k.local(last.t).key === k.local(Date.now()).key ? "today" : k.date(last.t)} at ${k.time(last.t)}, ${esc(label(last.cam).toLowerCase())}.` : "Not seen in this period."}</span></div><em>${here.length}</em></button>`;
    }).join("");
    root.querySelectorAll("[data-cam]").forEach((b) => {
      b.setAttribute("aria-pressed", b.dataset.cam === cam);
      b.querySelector("small").textContent = `${events.filter((e) => e.cam === b.dataset.cam && WHO[e.label]).length.toLocaleString()} walks`;
    });
    root.querySelectorAll("[data-days]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.days === days));
    const s = {};
    events.filter((e) => !WHO[e.label]).forEach((e) => (s[e.label] = (s[e.label] || 0) + 1));
    $(".heard section").innerHTML = Object.entries(s).sort((a, b) => b[1] - a[1]).map(([l, n]) => `<div><span>${esc(SOUND[l] || label(l))}</span><b>${n}</b></div>`).join("");
    const bark = events.filter((e) => e.label === "bark");
    $(".heard p").textContent = bark.length > 4 ? `The microphones caught this. Most barking starts around ${h12(mode(bark))}.` : Object.keys(s).length ? "The camera microphones caught this." : "The microphones caught nothing in this period.";
    layout();
  }
  async function picture() {
    const id = `camera.${cam}`;
    if (still[cam]) return;
    try {
      const img = new Image();
      img.src = await k.blob(`/api/camera_proxy/${id}`);
      await img.decode();
      still[cam] = img;
      layout();
    } catch { /* The trails still read on the dark ground. */ }
  }
  function layout() {
    W = mc.clientWidth;
    if (!W) return;
    const img = still[cam];
    aspect = img ? img.naturalHeight / img.naturalWidth : 9 / 16;
    H = W * aspect;
    mc.style.height = H + "px";
    tracks = events.filter((e) => e.cam === cam && WHO[e.label] && shown(e.who) && e.path.length).map((e) => {
      const xs = e.path.map((p) => p[0]), ys = e.path.map((p) => p[1]);
      return { e, c: color(e.who), pts: e.path.map((p) => [p[0] * W, p[1] * H, p[2]]), size: Math.max(...xs) - Math.min(...xs) + Math.max(...ys) - Math.min(...ys) };
    });
    base = document.createElement("canvas");
    const x = k.canvas(base, W, H);
    // Plain paint, not light: a busy path keeps its walkers' colors and never burns out to white.
    x.lineCap = x.lineJoin = "round";
    const a = Math.max(0.2, Math.min(0.8, 9 / Math.sqrt(tracks.length + 1)));
    for (const t of tracks) trace(x, t, a, 1);
    ground = document.createElement("canvas");
    const g = k.canvas(ground, W, H);
    g.fillStyle = "#0c0e0d"; g.fillRect(0, 0, W, H);
    if (img) { g.filter = "grayscale(1) contrast(1.05) brightness(.42)"; g.drawImage(img, 0, 0, W, H); g.filter = "none"; }
    bars = null;
    draw(); dial(); log();
  }
  // Smooth line through a track, up to share p of it.
  function trace(x, t, a, p, wide = 1) {
    const pts = t.pts, n = Math.max(1, Math.ceil(pts.length * p));
    if (n < 2 || t.size < 0.02) {
      x.globalAlpha = a * 0.7; x.fillStyle = t.c;
      x.beginPath(); x.arc(pts[0][0], pts[0][1], 2.6 * wide, 0, 7); x.fill();
      return;
    }
    x.beginPath(); x.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < n - 1; i++) x.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
    x.lineTo(pts[n - 1][0], pts[n - 1][1]);
    x.strokeStyle = t.c;
    x.globalAlpha = a * (wide > 1 ? 0.16 : 0.07); x.lineWidth = 9 * wide; x.stroke();
    x.globalAlpha = a; x.lineWidth = 1.7 * wide; x.stroke();
  }
  function draw() {
    if (!base) return;
    const x = k.canvas(mc, W, H);
    x.drawImage(ground, 0, 0, W, H);
    x.globalAlpha = hour == null ? 1 : 0.2;
    x.drawImage(base, 0, 0, W, H);
    x.globalCompositeOperation = "lighter";
    x.lineCap = x.lineJoin = "round";
    if (hour != null) for (const t of tracks) {
      const d = (hour - t.e.f + 24) % 24;
      if (d < 1) trace(x, t, 0.95 * (1 - d) ** 0.7, Math.min(1, d * 6 + 0.1), 1.35);
    }
    x.globalCompositeOperation = "source-over";
    if (hot) {
      trace(x, { ...hot, c: "#fff" }, 1, 1, 1.8);
      const q = hot.pts.at(-1);
      x.globalAlpha = 1; x.fillStyle = hot.c; x.strokeStyle = "#fff"; x.lineWidth = 2.5;
      x.beginPath(); x.arc(q[0], q[1], 7, 0, 7); x.fill(); x.stroke();
    }
    x.globalAlpha = 1;
  }
  function dial() {
    const w = dc.clientWidth, h = 132;
    if (!w) return;
    const face = k.canvas(dc, w, h);
    if (!bars || bars.w !== w) { bars = { w, c: document.createElement("canvas") }; hours(k.canvas(bars.c, w, h), w, h); }
    face.drawImage(bars.c, 0, 0, w, h);
    if (hour != null) { face.fillStyle = "#2f7d4f"; face.fillRect((hour / 24) * w - 2, 0, 4, h - 24); }
  }
  function hours(x, w, h) {
    const order = users.filter((u) => shown(u.id)), bins = Array.from({ length: 48 }, () => ({}));
    events.filter((e) => e.cam === cam && WHO[e.label]).forEach((e) => { const b = bins[Math.floor(e.f * 2)]; b[e.who] = (b[e.who] || 0) + 1; });
    const max = Math.max(1, ...bins.map((b) => order.reduce((s, u) => s + (b[u.id] || 0), 0)));
    bins.forEach((b, i) => {
      let y = h - 26;
      for (const u of order) {
        const v = ((b[u.id] || 0) / max) * (h - 34);
        if (!v) continue;
        x.fillStyle = "#111"; x.fillRect((i / 48) * w + 1, y - v, w / 48 - 2, v);
        x.fillStyle = u.color; x.fillRect((i / 48) * w + 2, y - v + 1, w / 48 - 4, Math.max(1, v - 1));
        y -= v;
      }
    });
    x.fillStyle = "#111"; x.fillRect(0, h - 26, w, 2);
    x.font = '600 15px "Atlas Familjen"'; x.textAlign = "center";
    for (let i = 0; i <= 24; i += w < 560 ? 6 : 3) { x.textAlign = i === 0 ? "left" : i === 24 ? "right" : "center"; x.fillText(i % 24 === 0 ? "Midnight" : i === 12 ? "Noon" : h12(i), (i / 24) * w, h - 6); }
  }
  function log() {
    const w = lc.clientWidth;
    if (!w) return;
    const now = Date.now(), n = Math.max(2, days), rh = days > 7 ? 17 : 30, left = 74;
    const keys = Array.from({ length: n }, (_, i) => k.local(now - i * k.DAY).key), h = n * rh + 24;
    lc.style.height = h + "px";
    const x = k.canvas(lc, w, h);
    logHits = [];
    x.font = '600 14px "Atlas Familjen"'; x.textBaseline = "middle";
    keys.forEach((key, i) => {
      x.fillStyle = "#17191a"; x.fillRect(left, i * rh + 2, w - left, rh - 4);
      x.fillStyle = "#111"; if (rh > 20 || i % 2 === 0) x.fillText(i === 0 ? "Today" : k.fmt(now - i * k.DAY, { weekday: "short", day: "numeric" }), 0, i * rh + rh / 2);
    });
    for (const e of events) {
      const i = keys.indexOf(e.day);
      if (i < 0 || !WHO[e.label] || !shown(e.who)) continue;
      const px = left + (e.f / 24) * (w - left - 3);
      x.fillStyle = color(e.who); x.globalAlpha = 0.85;
      x.fillRect(px, i * rh + 4, 2.5, rh - 8);
      logHits.push([px, i, e]);
    }
    x.globalAlpha = 1; x.fillStyle = "#111";
    for (let q = 0; q <= 24; q += w < 560 ? 12 : 6) { x.textAlign = q === 0 ? "left" : q === 24 ? "right" : "center"; x.fillText(q % 24 === 0 ? "Midnight" : q === 12 ? "Noon" : h12(q), left + (q / 24) * (w - left), h - 10); }
    lc.dataset.rh = rh;
  }
  // ---- pointing ----
  const near = (ev) => {
    const b = mc.getBoundingClientRect(), px = ev.clientX - b.left, py = ev.clientY - b.top;
    let best = null, bd = 18 ** 2;
    for (const t of tracks) {
      if (hour != null && (hour - t.e.f + 24) % 24 >= 1) continue;
      for (let i = 0; i < t.pts.length; i++) {
        const p = t.pts[i], q = t.pts[i + 1] || p;
        const L = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2, s = L ? Math.max(0, Math.min(1, ((px - p[0]) * (q[0] - p[0]) + (py - p[1]) * (q[1] - p[1])) / L)) : 0;
        const d = (px - p[0] - s * (q[0] - p[0])) ** 2 + (py - p[1] - s * (q[1] - p[1])) ** 2;
        if (d < bd) { bd = d; best = t; }
      }
    }
    return best;
  };
  const describe = (e) => `${users.find((u) => u.id === e.who)?.name.replace("Dogs, not named", "A dog").replace("Cats", "A cat").replace("People", "Someone") || e.label}, ${k.fmt(e.t, { weekday: "short", month: "short", day: "numeric" })}, ${k.time(e.t)}`;
  k.on(mc, "pointermove", (ev) => {
    if (play) return;
    const t = near(ev);
    if (t === hot) return;
    hot = t; tip.hidden = !t;
    if (t) {
      const q = t.pts.at(-1);
      tip.textContent = `${describe(t.e)}, ${Math.max(1, Math.round((t.e.end - t.e.t) / 1000))} s`;
      tip.style.left = Math.max(130, Math.min(W - 130, q[0])) + "px"; tip.style.top = Math.max(56, q[1]) + "px";
    }
    draw();
  });
  k.on(mc, "pointerleave", () => { hot = null; tip.hidden = true; draw(); });
  k.on(mc, "click", (ev) => { const t = near(ev); if (t) show(t.e); });
  k.on(lc, "click", (ev) => {
    const b = lc.getBoundingClientRect(), px = ev.clientX - b.left, i = Math.floor((ev.clientY - b.top) / lc.dataset.rh);
    const hit = logHits.filter((q) => q[1] === i).sort((a, c) => Math.abs(a[0] - px) - Math.abs(c[0] - px))[0];
    if (hit && Math.abs(hit[0] - px) < 14) show(hit[2]);
  });
  let open = null;
  async function show(e) {
    open = e;
    dlg.querySelector("b").textContent = `${describe(e)}, ${label(e.cam).toLowerCase()}`;
    dlg.querySelector(".clip").hidden = !e.clip;
    const pic = dlg.querySelector(".pic");
    pic.innerHTML = "";
    if (!dlg.open) dlg.showModal();
    try {
      const url = await k.blob(`/api/frigate/frigate/snapshot/${encodeURIComponent(e.id)}`);
      if (open === e) pic.innerHTML = `<img alt="${esc(describe(e))}" src="${url}">`;
    } catch { if (open === e) pic.innerHTML = `<p style="padding:40px 18px">Frigate no longer has a picture of this one.</p>`; }
  }
  k.on(dlg, "click", async (ev) => {
    if (ev.target === dlg || ev.target.closest(".shut")) return dlg.close();
    if (!ev.target.closest(".clip")) return;
    const e = open, pic = dlg.querySelector(".pic");
    try {
      const { path } = await k.ws({ type: "auth/sign_path", path: `/api/frigate/frigate/notifications/${e.id}/${e.cam}/clip.mp4`, expires: 600 });
      if (open !== e) return;
      const v = document.createElement("video");
      v.controls = v.autoplay = v.playsInline = v.muted = true;
      v.onerror = () => (pic.innerHTML = `<p style="padding:40px 18px">Frigate no longer has this clip.</p>`);
      v.src = k.h.hassUrl ? k.h.hassUrl(path) : path;
      pic.replaceChildren(v);
    } catch (err) { pic.textContent = `The clip did not open: ${err.message}`; }
  });
  k.on(dlg, "close", () => { open = null; dlg.querySelector(".pic").innerHTML = ""; });
  k.on(root, "click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.days) { days = +b.dataset.days; all(); load(); }
    if (b.dataset.cam) { cam = b.dataset.cam; hot = null; tip.hidden = true; all(); picture(); }
    if (b.dataset.who) { const w = b.dataset.who; off.has(w) ? off.delete(w) : off.add(w); all(); [...root.querySelectorAll("[data-who]")].find((q) => q.dataset.who === w)?.focus(); }
    if (b.classList.contains("go")) { play = !play; if (play && hour == null) hour = 5; b.textContent = play ? "Pause" : hour == null ? "Walk the day" : "Keep walking"; hot = null; tip.hidden = true; }
  });
  k.on(input, "input", () => { play = false; hour = +input.value >= 24 ? null : +input.value; $(".go").textContent = hour == null ? "Walk the day" : "Keep walking"; draw(); dial(); });
  let last = 0;
  k.frame((t) => {
    const dt = Math.min(100, t - last); last = t;
    if (!play) return;
    hour += (dt / 1000) * 0.8; // a day in 30 seconds
    if (hour >= 24) { hour = null; play = false; input.value = 24; $(".go").textContent = "Walk the day"; }
    else input.value = hour;
    draw(); dial();
  });
  let lw = 0;
  k.resize($(".map"), (w) => { if (w !== lw) { lw = w; layout(); } });
  k.font("Atlas Familjen").then(() => { bars = null; dial(); log(); });
  load(); picture();
  k.every(12e4, () => !play && !dlg.open && load());
  return {};
}
