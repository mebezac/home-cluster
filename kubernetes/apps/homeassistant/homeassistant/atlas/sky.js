// Radio Sky: the Bluetooth devices the proxies hear, drawn as a star atlas around the house.
const CSS = `
:host{container-type:inline-size;background:#17325c;color:#f3ead2;font:400 19px/1.45 "Atlas Fell",Georgia,serif}
*{box-sizing:border-box}
i,em{font-family:"Atlas Fell Italic",Georgia,serif;font-style:normal}
.wrap{display:grid;grid-template-columns:minmax(0,1fr) 372px;min-height:calc(100vh - var(--header-height,56px))}
.chart{position:sticky;top:0;height:calc(100vh - var(--header-height,56px));min-height:520px;min-width:0}
.chart canvas{position:absolute;inset:0;width:100%;height:100%;cursor:crosshair;touch-action:manipulation}
.head{position:absolute;left:clamp(16px,2.4vw,38px);top:clamp(14px,2.4vh,28px);max-width:264px;z-index:2;pointer-events:none}
h1{font-weight:400;font-size:clamp(38px,4.4vw,66px);line-height:.94;margin:0;letter-spacing:-.01em}
.head p{margin:12px 0 0;line-height:1.35}
aside{background:#f1e6c9;color:#1c2c4b;padding:26px 26px 40px}
h2{font-weight:400;font-size:29px;line-height:1.1;margin:0 0 6px}
aside p{margin:0 0 12px;line-height:1.35}
input{width:100%;font:inherit;color:inherit;background:none;border:0;border-bottom:2px solid #1c2c4b;padding:9px 0;min-height:44px;border-radius:0}
input::placeholder{color:#1c2c4bb5}
button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;text-align:left;padding:0}
button:focus-visible,input:focus-visible{outline:3px solid #b03a25;outline-offset:2px}
.cat{max-height:430px;overflow:auto;scrollbar-width:thin;scrollbar-color:#1c2c4b66 transparent;margin-bottom:28px}
.cat button{display:grid;grid-template-columns:26px 1fr auto;gap:8px;width:100%;padding:9px 4px 9px 0;border-bottom:1px solid #1c2c4b30;align-items:start;line-height:1.2}
.cat button[aria-pressed=true]{background:#1c2c4b;color:#f1e6c9}
.cat svg{width:22px;height:22px;margin:1px 0 0 2px}
.cat span{min-width:0;overflow-wrap:anywhere}
.cat small{display:block;font-size:16px;opacity:.85}
.ear button{display:grid;grid-template-columns:128px 1fr 32px;gap:10px;width:100%;align-items:center;padding:6px 0;min-height:38px}
.ear b{height:9px;background:#1c2c4b;display:block;font-weight:400}
.ear button[aria-pressed=true] b{background:#b03a25}
.ear span:last-child{text-align:right}
.tide{display:block;width:100%;height:110px;margin-top:6px}
section+section{margin-top:28px}
@container (max-width:1372px){.chart{display:flex;flex-direction:column}.head{position:relative;left:0;top:0;max-width:none;display:flex;gap:30px;align-items:center;padding:20px 30px 6px}.head h1{flex:none}.head p{margin:0;max-width:52ch}.sky{position:relative;flex:1;min-height:0}}
@container (max-width:860px){.head{display:block}.head p{margin-top:12px}.wrap{grid-template-columns:minmax(0,1fr)}.chart{position:relative;height:min(118vw,72vh);min-height:0;margin-top:0}.head{position:relative;left:0;top:0;padding:16px;max-width:none}.chart{display:contents}.sky{position:relative;height:min(112vw,70vh)}}
@container (min-width:1373px){.sky{position:absolute;inset:0}}
`;
const INK = "#f3ead2";
export function mount(root, k) {
  const { esc } = k;
  root.innerHTML = `<style>${CSS}</style><div class="wrap"><div class="chart"><div class="head"><h1>Radio Sky</h1><p>Listening for Bluetooth</p></div><div class="sky"><canvas></canvas></div></div>
<aside><section><h2>Catalogue</h2><input type="search" name="find" placeholder="Find a device" aria-label="Find a device"><div class="cat"></div></section><section><h2>Which rooms hear best</h2><p>Devices heard in the last 30 seconds. Select a room to see its reach.</p><div class="ear"></div></section><section><h2>The tide of devices</h2><p class="tp"></p><canvas class="tide"></canvas></section></aside></div>`;
  const $ = (s) => root.querySelector(s), cv = $(".sky canvas"), sky = $(".sky");
  let W = 0, H = 0, ears = [], stars = [], sel = null, ear = null, q = "", seen = new Map(), meteors = [], first = true, bg = null, dirty = true;
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
  const floorOf = (d) => k.h.floors?.[k.h.areas?.[d.area_id]?.floor_id]?.level;

  async function poll() {
    let r;
    try { r = (await k.ws({ type: "call_service", domain: "bermuda", service: "dump_devices", service_data: {}, return_response: true })).response; }
    catch (e) { $(".head p").textContent = `Bermuda did not answer: ${e.message}. Check the Bermuda integration.`; return; }
    if (k.signal.aborted) return;
    const all = Object.values(r);
    ears = all.filter((d) => d._is_scanner).map((d) => ({ id: d.address, name: d.area_name || d.name, level: floorOf(d), area: d.area_id }));
    const by = new Map(ears.map((e) => [e.id, e]));
    let now = 0;
    for (const d of all) for (const a of Object.values(d.adverts || {})) if (a.stamp > now) now = a.stamp;
    const old = new Map(stars.map((s) => [s.id, s]));
    stars = [];
    for (const d of all) {
      if (d._is_scanner) continue;
      const hear = new Map();
      for (const a of Object.values(d.adverts || {})) {
        const e = by.get(a.scanner_address);
        if (e && a.stamp && now - a.stamp < 30 && (!hear.has(e) || a.rssi > hear.get(e))) hear.set(e, a.rssi);
      }
      if (!hear.size) continue;
      const mac = /^([0-9a-f]{2}[:_ ]){2,}|^[a-z0-9_]*_([0-9a-f]{2}_){5}[0-9a-f]{2}$/i;
      const reg = /^private ble device/i.test(d.name_devreg || "") ? "" : d.name_devreg;
      const raw = (d.name_by_user || reg || d.name_bt_local_name || d.name || "").replace(/ ?\(?BT_TC_[O0-9]+\)?| BLE$/g, "").trim() || d.name;
      const anon = !raw || mac.test(raw) || /\[[0-9a-f:]+\]/i.test(raw);
      const maker = (d.manufacturer || "").replace(/,? ?(Inc|Co|Ltd|Corporation|Technology|Electronics|A\/S|Information|Equipment)\b\.?,?/gi, "").replace(/[ ,.]+$/, "").trim();
      const best = [...hear].sort((a, b) => b[1] - a[1]);
      const o = old.get(d.address);
      stars.push({ id: d.address, name: anon ? (maker ? `Unnamed ${maker} device` : "Unnamed device") : raw, anon, maker, hear, best, rssi: best[0][1], mine: d.create_sensor || d.metadevice_type?.includes?.("private_ble_device"), x: o?.x, y: o?.y });
    }
    // One device can appear under its own and its private identity: keep the private one.
    const own = new Set(all.filter((d) => d.metadevice_sources?.length && d.create_sensor).flatMap((d) => d.metadevice_sources));
    stars = stars.filter((s) => !own.has(s.id)).sort((a, b) => b.rssi - a.rssi);
    place();
    for (const s of stars) {
      if (!first && !seen.has(s.id) && !k.calm) meteors.push({ s, t0: performance.now() + Math.random() * 6000 });
      seen.set(s.id, 1);
    }
    first = false;
    words(); list(); earList();
  }

  // Proxies sit by floor, like the house. A device sits between the proxies that hear it,
  // pushed out from the middle as its best signal gets weaker.
  function place() {
    if (!W) return;
    const cx = W < 1000 ? W / 2 : W * 0.57, cy = H * 0.5, R = Math.min(W * 0.92, H * 0.93) * 0.482;
    const inside = ears.filter((e) => e.level != null), out = ears.filter((e) => e.level == null);
    const levels = [...new Set(inside.map((e) => e.level))].sort((a, b) => b - a);
    levels.forEach((l, i) => {
      const row = inside.filter((e) => e.level === l).sort((a, b) => a.name.localeCompare(b.name));
      row.forEach((e, j) => { e.x = cx + ((j + 0.5) / row.length - 0.5) * R * (0.42 + row.length * 0.17) - R * 0.07; e.y = cy + ((i + 0.5) / levels.length - 0.5) * R * 0.85 + (j % 2 ? 1 : -1) * R * 0.035; });
    });
    out.forEach((e, j) => { e.x = cx + R * 0.56; e.y = cy + R * (0.2 + j * 0.16); });
    const taken = [];
    for (const s of stars) {
      let sx = 0, sy = 0, sw = 0;
      for (const [e, r] of s.hear) { const w = 10 ** (r / 18); sx += e.x * w; sy += e.y * w; sw += w; }
      sx /= sw; sy /= sw;
      const far = Math.max(0, Math.min(1, (-52 - s.rssi) / 46)), h = hash(s.id);
      const ang = s.hear.size === 1 || Math.hypot(sx - cx, sy - cy) < 8 ? Math.atan2(sy - cy, sx - cx) + (h - 0.5) * 2.4 : Math.atan2(sy - cy, sx - cx) + (h - 0.5) * 1.5;
      const rad = R * (0.12 + far * 0.8) * (0.93 + hash(s.id + "r") * 0.14);
      const m = 0.25 + far * 0.75;
      let x = sx * (1 - m) + (cx + Math.cos(ang) * rad) * m, y = sy * (1 - m) + (cy + Math.sin(ang) * rad) * m;
      for (let i = 0; i < 24 && taken.some((t) => Math.hypot(t[0] - x, t[1] - y) < 15); i++) { x += Math.cos(h * 40 + i) * 7; y += Math.sin(h * 40 + i) * 7; }
      const d = Math.hypot(x - cx, y - cy); if (d > R * 0.97) { x = cx + ((x - cx) / d) * R * 0.97; y = cy + ((y - cy) / d) * R * 0.97; }
      taken.push([x, y]);
      s.x = x; s.y = y;
      s.mag = Math.max(1.6, 9 * (1 - far) ** 1.1 + 1.6) * (s.anon ? 0.72 : 1);
    }
    ground(cx, cy, R);
    dirty = true;
  }
  function ground(cx, cy, R) {
    bg = document.createElement("canvas");
    const x = k.canvas(bg, W, H);
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.hypot(W, H) * 0.62);
    g.addColorStop(0, "#24487d"); g.addColorStop(0.6, "#1b3a69"); g.addColorStop(1, "#122a50");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.strokeStyle = INK;
    // Graduated rim, like an engraved planisphere.
    x.globalAlpha = 0.75; x.lineWidth = 1.4;
    for (const r of [1.0, 1.035]) { x.beginPath(); x.arc(cx, cy, R * r, 0, 7); x.stroke(); }
    x.lineWidth = 1;
    for (let i = 0; i < 180; i++) { const a = (i / 180) * Math.PI * 2, l = i % 15 ? (i % 5 ? 1.012 : 1.02) : 1.035; x.beginPath(); x.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.lineTo(cx + Math.cos(a) * R * l, cy + Math.sin(a) * R * l); x.stroke(); }
    x.globalAlpha = 0.2;
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; x.beginPath(); x.moveTo(cx + Math.cos(a) * R * 0.14, cy + Math.sin(a) * R * 0.14); x.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); x.stroke(); }
    x.setLineDash([2, 6]);
    const ring = (f, t) => { x.globalAlpha = 0.42; x.beginPath(); x.arc(cx, cy, R * f, 0, 7); x.stroke(); x.globalAlpha = 0.85; x.fillStyle = INK; x.font = `${W < 600 ? 14 : 17}px "Atlas Fell Italic"`; x.textAlign = "center"; x.fillText(t, cx, cy + R * f - 7); };
    ring(0.6, "in or near the house"); ring(0.96, "faint: neighbours and passers-by");
    x.setLineDash([]); x.globalAlpha = 1;
  }
  const star = (x, px, py, r, n, inner, rot = -Math.PI / 2) => {
    x.beginPath();
    for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, q = i % 2 ? r * inner : r; x.lineTo(px + Math.cos(a) * q, py + Math.sin(a) * q); }
    x.closePath(); x.fill();
  };
  const glyph = (x, s, r = s.mag) => {
    if (s.mine) { star(x, s.x, s.y, r * 1.5 + 3, 8, 0.42); return; }
    if (!s.anon) { star(x, s.x, s.y, r + 2.5, s.hear.size > 4 ? 6 : 5, 0.45); return; }
    x.beginPath(); x.arc(s.x, s.y, Math.max(1.5, r * 0.62), 0, 7); x.fill();
  };
  function draw(t) {
    const x = k.canvas(cv, W, H);
    x.drawImage(bg, 0, 0, W, H);
    // The house as a constellation: nearest-neighbour chain between proxies.
    if (ears.length > 1) {
      x.strokeStyle = INK; x.globalAlpha = 0.55; x.lineWidth = 1.2;
      const inTree = [ears[0]], rest = ears.slice(1);
      while (rest.length) {
        let b = null;
        for (const a of inTree) for (const c of rest) { const d = Math.hypot(a.x - c.x, a.y - c.y); if (!b || d < b[0]) b = [d, a, c]; }
        x.beginPath(); x.moveTo(b[1].x, b[1].y); x.lineTo(b[2].x, b[2].y); x.stroke();
        inTree.push(b[2]); rest.splice(rest.indexOf(b[2]), 1);
      }
    }
    const lit = (s) => (!sel || sel === s) && (!ear || s.hear.has(ear)) && (!q || match(s));
    if (sel || ear) {
      x.lineWidth = 1.6;
      for (const s of stars) for (const [e, r] of s.hear) {
        if (sel ? s !== sel : e !== ear) continue;
        x.strokeStyle = "#ffb27a"; x.globalAlpha = Math.max(0.16, Math.min(1, (r + 104) / 45));
        x.beginPath(); x.moveTo(s.x, s.y); x.lineTo(e.x, e.y); x.stroke();
      }
    }
    for (const s of stars) {
      const on = lit(s);
      x.globalAlpha = on ? (s.anon ? 0.82 : 1) * (k.calm || s.anon ? 1 : 0.9 + 0.1 * Math.sin(t / 700 + hash(s.id) * 40)) : 0.16;
      x.fillStyle = s === sel ? "#ffb27a" : s.mine ? "#ffd98a" : INK;
      glyph(x, s);
    }
    x.globalAlpha = 1; x.textAlign = "center";
    const small = W < 600, boxes = [];
    x.font = `${small ? 16 : 20}px "Atlas Fell"`;
    for (const e of ears) {
      x.strokeStyle = e === ear ? "#ffb27a" : INK; x.lineWidth = 2; x.fillStyle = "#17325c";
      x.beginPath(); x.arc(e.x, e.y, 7, 0, 7); x.fill(); x.stroke();
      x.beginPath(); x.arc(e.x, e.y, 2.2, 0, 7); x.fillStyle = x.strokeStyle; x.fill();
      const w = x.measureText(e.name).width; boxes.push([e.x - w / 2, e.y - 32, w, 20], [e.x - 9, e.y - 9, 18, 18]);
      x.lineWidth = 5; x.strokeStyle = "#1d3d6d"; x.strokeText(e.name, e.x, e.y - 15); x.fillStyle = INK; x.fillText(e.name, e.x, e.y - 15);
    }
    // Names, strongest first, wherever there is room.
    x.font = `${small ? 14 : 17}px "Atlas Fell Italic"`; x.textAlign = "left";
    let left = small ? 7 : 22;
    for (const s of [...stars].sort((a, b) => (b === sel) - (a === sel) || !!b.mine - !!a.mine)) {
      if ((s.anon && s !== sel) || !lit(s) || (left <= 0 && s !== sel)) continue;
      const n = s.name.length > 26 ? s.name.slice(0, 25) + "…" : s.name, w = x.measureText(n).width;
      const spots = [[s.x + s.mag + 8, s.y - 9], [s.x - s.mag - 8 - w, s.y - 9], [s.x - w / 2, s.y + s.mag + 6], [s.x - w / 2, s.y - s.mag - 24]];
      const p = spots.find(([a, b]) => a > 4 && a + w < W - 4 && !boxes.some((q) => a < q[0] + q[2] + 6 && a + w > q[0] - 6 && b < q[1] + q[3] && b + 18 > q[1])) || (s === sel ? spots[0] : null);
      if (!p) continue;
      boxes.push([p[0], p[1], w, 18]); left--;
      x.lineWidth = 4; x.strokeStyle = "#1a3866"; x.strokeText(n, p[0], p[1] + 14);
      x.fillStyle = s === sel ? "#ffb27a" : s.mine ? "#ffd98a" : INK; x.fillText(n, p[0], p[1] + 14);
    }
    meteors = meteors.filter((m) => t - m.t0 < 1500);
    for (const m of meteors) {
      const p = (t - m.t0) / 1500;
      if (p < 0) continue;
      const a = hash(m.s.id) * 6.28, d = (1 - Math.min(1, p * 1.6)) * 260, ex = m.s.x + Math.cos(a) * d, ey = m.s.y + Math.sin(a) * d;
      const g = x.createLinearGradient(ex, ey, ex + Math.cos(a) * 90, ey + Math.sin(a) * 90);
      g.addColorStop(0, INK); g.addColorStop(1, "#f3ead200");
      x.globalAlpha = Math.min(1, (1 - p) * 2); x.strokeStyle = g; x.lineWidth = 2.4;
      x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex + Math.cos(a) * 90, ey + Math.sin(a) * 90); x.stroke();
    }
    x.globalAlpha = 1;
  }
  const match = (s) => `${s.name} ${s.maker} ${s.best[0][0].name}`.toLowerCase().includes(q);
  function words() {
    const anon = stars.filter((s) => s.anon).length, apple = stars.filter((s) => /apple/i.test(s.maker)).length, faint = stars.filter((s) => s.rssi < -88).length;
    $(".head p").textContent = `The house hears ${stars.length} Bluetooth devices right now. ${anon} hide their names${apple > 3 ? `, and ${apple} are made by Apple` : ""}. ${faint} are so faint that they are probably not yours.`;
  }
  const strength = (r) => (r > -65 ? "very close" : r > -78 ? "close" : r > -88 ? "far" : "very faint");
  let listKey = "";
  function list() {
    const rows = stars.filter((s) => !q || match(s)).sort((a, b) => a.anon - b.anon || b.rssi - a.rssi);
    const html = rows.map((s) => `<button data-id="${esc(s.id)}" aria-pressed="${s === sel || sel?.id === s.id}"><svg viewBox="-11 -11 22 22" fill="currentColor" aria-hidden="true">${s.anon ? `<circle r="3.6"/>` : `<path d="${Array.from({ length: s.mine ? 16 : 12 }, (_, i) => { const n = s.mine ? 8 : 6, a = -Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? 4 : 10; return `${i ? "L" : "M"}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join("")}Z"/>`}</svg><span>${esc(s.name)}<small>${s.maker && !s.anon ? esc(s.maker) + ". " : ""}Nearest ${esc(s.best[0][0].name)}, ${strength(s.rssi)}</small></span><em>${s.hear.size} of ${ears.length}</em></button>`).join("") || "<p>No device matches. Try part of a name, a maker, or a room.</p>";
    if (html === listKey) return;
    listKey = html;
    const c = $(".cat"), y = c.scrollTop, f = root.getRootNode().activeElement?.dataset?.id;
    c.innerHTML = html; c.scrollTop = y;
    if (f) [...c.querySelectorAll("button")].find((b) => b.dataset.id === f)?.focus({ preventScroll: true });
  }
  function earList() {
    const n = new Map(ears.map((e) => [e, stars.filter((s) => s.hear.has(e)).length])), max = Math.max(1, ...n.values());
    $(".ear").innerHTML = [...n].sort((a, b) => b[1] - a[1]).map(([e, c]) => `<button data-ear="${esc(e.id)}" aria-pressed="${ear?.id === e.id}"><span>${esc(e.name)}</span><b style="width:${(c / max) * 100}%"></b><span>${c}</span></button>`).join("");
  }
  async function tide() {
    const id = "sensor.bermuda_global_visible_device_count", c = $(".tide");
    const r = (await k.stats([id], Date.now() - 7 * k.DAY, "hour"))[id] || [], w = c.clientWidth;
    if (r.length < 24 || !w) { $(".tp").textContent = "A day of history is needed first."; return; }
    const x = k.canvas(c, w, 110), v = r.map((p) => p.mean), hi = Math.max(...v), lo = Math.min(...v), t0 = r[0].start, t1 = r.at(-1).start;
    const top = r[v.indexOf(hi)], low = r[v.indexOf(lo)];
    $(".tp").textContent = `The last 7 days. Most: ${Math.round(hi)} devices on ${k.weekday(top.start)} at ${k.fmt(top.start, { hour: "numeric" })}. Fewest: ${Math.round(lo)} on ${k.weekday(low.start)} at ${k.fmt(low.start, { hour: "numeric" })}.`;
    const X = (t) => ((t - t0) / (t1 - t0)) * w, Y = (q) => 84 - (q / hi) * 78;
    x.fillStyle = "#1c2c4b"; x.beginPath(); x.moveTo(0, 84);
    r.forEach((p) => x.lineTo(X(p.start), Y(p.mean))); x.lineTo(w, 84); x.fill();
    x.font = '16px "Atlas Fell"'; x.textAlign = "center";
    for (const p of r) if (k.local(p.start).hour === 12) x.fillText(k.fmt(p.start, { weekday: "short" }), Math.max(14, Math.min(w - 14, X(p.start))), 104);
  }
  const pick = (s) => { sel = s && sel?.id === s.id ? null : s; ear = null; listKey = ""; list(); earList(); };
  k.on($(".cat"), "click", (e) => { const b = e.target.closest("button"); if (b) pick(stars.find((s) => s.id === b.dataset.id)); });
  k.on($(".ear"), "click", (e) => { const b = e.target.closest("button"); if (!b) return; const n = ears.find((x) => x.id === b.dataset.ear); ear = ear?.id === n.id ? null : n; sel = null; list(); earList(); [...root.querySelectorAll("[data-ear]")].find((x) => x.dataset.ear === n.id)?.focus(); });
  k.on($("input"), "input", (e) => { q = e.target.value.trim().toLowerCase(); sel = null; list(); });
  const hit = (e) => {
    const b = cv.getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top;
    const s = stars.map((s) => [Math.hypot(s.x - px, s.y - py), s]).sort((a, c) => a[0] - c[0])[0];
    return s && s[0] < 24 ? s[1] : null;
  };
  k.on(cv, "click", (e) => { const s = hit(e); s ? pick(s) : ((sel = ear = null), (listKey = ""), list(), earList()); if (sel) { const b = [...root.querySelectorAll(".cat button")].find((x) => x.dataset.id === sel.id), c = $(".cat"); if (b) c.scrollTop = b.offsetTop - c.offsetTop - 80; } });
  let last = 0;
  k.frame((t) => { if (!W || !bg || t - last < (meteors.length ? 16 : 90)) return; last = t; draw(t); });
  k.resize(sky, (w, h) => { if (w === W && h === H) return; W = w; H = h; place(); });
  Promise.all([k.font("Atlas Fell"), k.font("Atlas Fell Italic")]).then(() => { place(); tide().catch(() => {}); });
  poll();
  k.every(2e4, () => {
    const s = sel?.id, e = ear?.id;
    poll().then(() => { sel = stars.find((x) => x.id === s) || null; ear = ears.find((x) => x.id === e) || null; listKey = ""; list(); earList(); });
  });
  return {};
}
