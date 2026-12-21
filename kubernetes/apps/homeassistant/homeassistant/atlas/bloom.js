// Bloom: a see-through coffee brewer. Replays recorded Aiden brews, or runs any saved recipe dry.
// The step times are the brewer's own. The liquid between them is a simulation.
const CSS = `
:host{container-type:inline-size;background:#e9f0f2;color:#2a120a;font:500 17px/1.45 "Atlas Gabarito",system-ui,sans-serif}
*{box-sizing:border-box}
h1,h2,.clock,.now b{font-family:"Atlas Shrikhand",Georgia,serif;font-weight:400;letter-spacing:0}
button,input,select{font:inherit;color:inherit}
button{background:none;border:0;padding:0;cursor:pointer;text-align:left}
button:focus-visible,input:focus-visible,select:focus-visible{outline:3px solid #0f6ea8;outline-offset:3px}
.hero{position:relative;background:radial-gradient(60% 75% at 50% 48%,#fff 0 45%,#e9f0f200),linear-gradient(#dbe6ea,#e9f0f2)}
.stage{position:relative;height:clamp(460px,calc(100vh - var(--header-height,56px) - 178px),860px)}
.stage canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y}
.lead{position:absolute;left:clamp(18px,3cqw,52px);top:clamp(18px,4.2vh,44px);width:31cqw;pointer-events:none}
h1{font-size:clamp(28px,3.1cqw,50px);line-height:1.08;margin:0;text-wrap:balance}
.lead p{margin:14px 0 0;max-width:36ch;text-wrap:pretty}
.clock{display:inline-block;font-size:clamp(72px,11.4cqw,190px);line-height:1;margin:clamp(6px,2vh,26px) 0 0 -.03em;padding:.06em .06em .04em .03em;font-variant-numeric:tabular-nums;background:linear-gradient(0deg,#3c1509,#8c3a12 calc(var(--f)*70%),#c97a35 calc(var(--f)*100%),#b9cdd6 calc(var(--f)*100% + .5%));-webkit-background-clip:text;background-clip:text;color:transparent}
.now{position:absolute;right:clamp(18px,3cqw,52px);top:clamp(18px,4.2vh,44px);width:26cqw}
.now b{display:block;font-size:clamp(26px,2.7cqw,42px);line-height:1.1}
.now p{margin:8px 0 0;max-width:30ch;text-wrap:pretty}
.now dl{margin:clamp(14px,3vh,30px) 0 0;display:grid;grid-template-columns:auto 1fr;gap:5px 16px;align-items:baseline}
.now dt{color:#5a4a43}.now dd{margin:0;font-weight:700;font-variant-numeric:tabular-nums}
.stir{position:absolute;right:clamp(18px,3cqw,52px);bottom:16px;width:26cqw}
.stir button{border:2px solid #2a120a;border-radius:99px;padding:8px 22px;min-height:46px;font-weight:700}
.stir button:hover{background:#2a120a;color:#fff}
.stir p{margin:8px 0 0;font-size:15px;line-height:1.35;color:#4d3b34;max-width:32ch}
.deck{display:grid;grid-template-columns:auto 1fr;gap:0 clamp(14px,2cqw,30px);align-items:center;padding:0 clamp(18px,3cqw,52px) 22px}
.go{background:#2a120a;color:#fff;border-radius:99px;min-height:56px;min-width:132px;padding:0 26px;font-weight:700;text-align:center}
.go:hover{background:#5b2410}
.dial{position:relative;height:104px;min-width:0}
.dial canvas{position:absolute;inset:0;width:100%;height:100%}
.dial input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:ew-resize;margin:0}
.dial:focus-within{outline:3px solid #0f6ea8;outline-offset:3px}
.picks{grid-column:1/-1;display:flex;gap:8px;overflow-x:auto;scrollbar-width:thin;padding:14px 2px 4px}
.picks button{flex:none;padding:8px 16px;min-height:44px;border-radius:99px;background:#fff;font-weight:600}
.picks button[aria-pressed=true]{background:#2a120a;color:#fff}
.body{padding:clamp(44px,6cqw,84px) clamp(18px,3cqw,52px) 70px;background:#fff;display:grid;gap:clamp(56px,7cqw,100px)}
h2{font-size:clamp(28px,3.1cqw,46px);line-height:1.08;margin:0;text-wrap:balance}
.body p{margin:10px 0 0;max-width:62ch;text-wrap:pretty}
.head{display:flex;flex-wrap:wrap;gap:18px 48px;align-items:end;justify-content:space-between}
.amt{min-width:min(330px,100%)}
.amt label{display:flex;justify-content:space-between;font-weight:700}
.amt input{width:100%;height:44px;accent-color:#2a120a;margin:0;display:block}
.rows{margin-top:20px;border-top:2px solid #2a120a}
.row{display:grid;grid-template-columns:190px minmax(0,1fr) 92px 78px 72px;gap:clamp(12px,2cqw,30px);align-items:center;width:100%;padding:10px 0;border-bottom:1px solid #cfdadd}
.row:hover{background:#f1f6f7}
.row[aria-pressed=true]{background:#2a120a;color:#fff;box-shadow:-14px 0 #2a120a,14px 0 #2a120a}
.row[aria-pressed=true] small{color:#e5d8d0}
.row svg{display:block;width:100%;height:46px;overflow:visible}
.row strong{display:block;font-weight:700;font-size:18px;line-height:1.2;overflow-wrap:anywhere}
.row small,.keys{font-size:15px;color:#5a4a43;line-height:1.3}
.row span{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
.keys{display:grid;grid-template-columns:190px minmax(0,1fr) 92px 78px 72px;gap:clamp(12px,2cqw,30px);margin-top:24px}
.keys+.rows{margin-top:6px}
.wide{position:relative;margin-top:22px}
.wide canvas{display:block;width:100%}
.opts{display:flex;flex-wrap:wrap;gap:12px 30px;align-items:center}
.seg{display:flex;border:2px solid #2a120a;border-radius:99px;overflow:hidden}
.seg button{padding:8px 18px;min-height:44px;font-weight:700}
.seg button[aria-pressed=true]{background:#2a120a;color:#fff}
.opts select{background:#fff;border:2px solid #2a120a;border-radius:99px;padding:8px 14px;min-height:48px;font-weight:700}
.buzz canvas{cursor:ew-resize;touch-action:pan-y}
.fine{font-size:15px;color:#4d3b34}
@container (max-width:860px){
.stage{height:auto;display:flex;flex-direction:column}
.lead,.now,.stir{position:relative;inset:auto;width:auto}
.lead{padding:18px 18px 0;order:0;display:grid;grid-template-columns:1fr}
h1{font-size:30px}.lead p{margin-top:8px;max-width:none}
.clock{font-size:92px;margin-top:6px;justify-self:start}
.view{position:relative;height:min(128cqw,560px);order:1}
.now{padding:4px 18px 0;order:2}.now b{font-size:28px}.now p{max-width:none}
.stir{padding:16px 18px 6px;order:3}.stir p{max-width:none}
.deck{grid-template-columns:1fr;gap:12px;padding-top:14px}.go{order:2}.picks{order:3}
.keys{display:none}
.row{grid-template-columns:84px minmax(0,1fr) auto;gap:4px 14px}.row svg{height:40px}
.row svg text{display:none}.row span:nth-child(3)::before{content:"Grinder: ";font-weight:500}
.row span{font-size:15px;grid-row:2;font-weight:600}.row{grid-template-columns:128px minmax(0,1fr) auto}.row strong{grid-column:1}.row>div:nth-child(2){grid-column:2/4;grid-row:1}
.row span:nth-child(3){grid-column:1}.row span:nth-child(4){grid-column:2}.row span:nth-child(5){grid-column:3}
}
@container (min-width:861px){.view{position:absolute;inset:0}}
`;
const ID = "sensor.aiden_";
const FLOW = 3.5; // ml per second from the shower head: matches the recorded steps to about a second
const DRIP = 52; // seconds from pump off to done, from the same records
const HOLD = 2; // grams of water a gram of spent coffee keeps
const INK = "#2a120a", WATER = "#2f95cf", LINE = "#cfdadd";
const K = [0.5, 1.42, 2.9]; // light lost per unit of strength: red passes, blue does not
const tint = (c) => K.map((a, i) => Math.round([255, 252, 246][i] * Math.exp(-a * c)));
const rgb = (c, a = 1) => `rgba(${tint(c)},${a})`;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const mmss = (s) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;
const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// Recipe names carry grinder settings ("6.0 Some Coffee Opus 2 6.0 S / 7.5 B"). Take them apart.
export function grind(title) {
  const pick = (l) => +(title.match(new RegExp(`(\\d+\\.\\d)\\s*${l}\\b`)) || title.match(new RegExp(`\\b${l}\\s?(\\d+(?:\\.\\d+)?)`)) || [])[1] || null;
  const lead = +(title.match(/^(\d{1,2}\.\d)\b/) || [])[1] || null;
  return { single: pick("S") ?? lead, batch: pick("B") };
}
export const clean = (title) =>
  title.replace(/^\d+\.\d(\/\d+\.\d)?\s+/, "").replace(/\bOpus 2\b.*$/, "").replace(/\s\d+(\.\d+)?\s*S\s*\/\s*\d+(\.\d+)?\s*B.*$/, "").replace(/\s*\(Copy\)/, "").replace(/[\s-]+$/, "").replace(/\s+-\s+/g, ", ").trim() || title;
const isDecaf = (t) => /decaf/i.test(t || "");
const isWater = (t) => /bypass/i.test(t || "");

// Pour steps for a recipe and an amount of water.
export function steps(r, ml) {
  const one = ml <= 450, dose = ml / r.ratio, out = [];
  const n = Math.max(1, (one ? r.ssPulsesEnabled && r.ssPulsesNumber : r.batchPulsesEnabled && r.batchPulsesNumber) || 1);
  const gap = (one ? r.ssPulsesInterval : r.batchPulsesInterval) || 0, temps = (one ? r.ssPulseTemperatures : r.batchPulseTemperatures) || [];
  let t = 0, left = ml;
  const add = (kind, w, rest, temp) => { const p = w / FLOW; out.push({ kind, t0: t, t1: t + p + rest, pour: p, ml: w, temp }); t += p + rest; left -= w; };
  if (r.bloomEnabled && r.bloomRatio) add("Bloom", Math.min(ml * 0.6, dose * r.bloomRatio), r.bloomDuration || 0, r.bloomTemperature);
  const each = left / n;
  for (let i = 0; i < n; i++) add(n > 1 ? `Pulse ${i + 1}` : "Pour", each, gap, temps[i] ?? temps.at(-1) ?? r.overallTemperature);
  out.push({ kind: "Drip down", t0: t, t1: t + DRIP, pour: 0, ml: 0 });
  return out;
}

// Water in, coffee out, twice a second. One well-mixed bed that dissolves and drains.
function brew(list, ml, dose) {
  const dt = 0.5, dur = list.at(-1).t1, n = Math.ceil(dur / dt) + 1, a = { dt, dur, n };
  for (const k of ["in", "out", "bed", "c", "q", "on", "swell"]) a[k] = new Float32Array(n);
  let W = 0, D = 0, S = dose * 0.24, I = 0, O = 0, wet = 0;
  for (let i = 0; i < n; i++) {
    const t = i * dt, s = list.find((x) => t + dt / 2 < x.t1) || list.at(-1), on = s.pour && t - s.t0 < s.pour ? 1 : 0;
    const p = s.pour ? (s.ml / s.pour) * Math.max(0, Math.min(t + dt, s.t0 + s.pour) - Math.max(t, s.t0)) : 0;
    W += p; I += p;
    const g = S * 0.011 * dt * clamp(W / (dose || 1), 0, 1.6) * (1.25 - 0.5 * clamp(D / (W * 0.12 + 0.01), 0, 1));
    S -= g; D += g;
    const q = Math.min(W, Math.max(0, W - HOLD * dose) * 0.062) * dt * (t > dur - 12 ? 1.6 : 1), c = W > 0.5 ? D / W : 0;
    W -= q; D -= q * c; O += q;
    if (W > 1) wet += dt;
    a.in[i] = I; a.out[i] = O; a.bed[i] = W; a.c[i] = c * 100; a.q[i] = q / dt; a.on[i] = on;
    a.swell[i] = wet ? clamp(wet / 14, 0, 1) * Math.exp(-Math.max(0, wet - 40) / 45) : 0;
  }
  return a;
}
const at = (m, key, t) => { const x = clamp(t / m.dt, 0, m.n - 1.001), i = Math.floor(x); return m[key][i] + (m[key][i + 1] - m[key][i]) * (x - i); };

// Coffee in the glass: a small incompressible fluid. Strong coffee is denser, so it sinks and swirls.
class Glass {
  constructor(nx, ny) {
    Object.assign(this, { nx, ny, N: nx + 2, top: ny + 1 });
    for (const k of ["u", "v", "c", "p", "d", "t"]) this[k] = new Float32Array((nx + 2) * (ny + 2));
    this.img = document.createElement("canvas"); this.img.width = nx; this.img.height = ny;
    this.x = this.img.getContext("2d"); this.px = this.x.createImageData(nx, ny);
    this.path = Float32Array.from({ length: nx + 2 }, (_, i) => Math.sqrt(Math.max(0.05, 1 - ((i - (nx + 1) / 2) / (nx / 2 + 1)) ** 2)));
  }
  fill(level, layer) {
    const { nx, ny, N } = this;
    this.u.fill(0); this.v.fill(0); this.p.fill(0); this.c.fill(0);
    this.top = clamp(Math.round(ny + 1 - level * ny), 1, ny + 1);
    for (let j = this.top; j <= ny; j++) { const c = layer((ny - j + 0.5) / Math.max(1, ny + 1 - this.top)); for (let i = 1; i <= nx; i++) this.c[i + j * N] = c * (0.97 + 0.06 * rnd(i * 3 + j * 91)); }
  }
  edge(a, su, sv) {
    const { nx, ny, N, top } = this;
    for (let j = top - 1; j <= ny + 1; j++) { a[j * N] = su * a[1 + j * N]; a[nx + 1 + j * N] = su * a[nx + j * N]; }
    for (let i = 0; i <= nx + 1; i++) { a[i + (top - 1) * N] = sv * a[i + top * N]; a[i + (ny + 1) * N] = sv * a[i + ny * N]; }
  }
  carry(a, su, sv, dt) {
    const { nx, ny, N, top, u, v, t } = this;
    this.edge(a, su, sv); t.set(a);
    for (let j = top; j <= ny; j++) for (let i = 1; i <= nx; i++) {
      const o = i + j * N, x = clamp(i - dt * u[o], 0.5, nx + 0.5), y = clamp(j - dt * v[o], top - 0.5, ny + 0.5);
      const a0 = x | 0, b0 = y | 0, f = x - a0, g = y - b0, q = a0 + b0 * N;
      a[o] = (t[q] * (1 - f) + t[q + 1] * f) * (1 - g) + (t[q + N] * (1 - f) + t[q + N + 1] * f) * g;
    }
  }
  step(level, drop, cin, rate, stir, dt) {
    const { nx, ny, N, u, v, c, p, d } = this;
    const want = clamp(Math.round(ny + 1 - level * ny), 1, ny + 1);
    while (this.top > want) { this.top--; for (let i = 0; i <= nx + 1; i++) { const o = i + this.top * N; c[o] = this.top < ny ? c[o + N] * 0.6 + cin * 0.4 : cin; u[o] = v[o] = p[o] = 0; } }
    const top = this.top; if (top > ny - 1) return;
    let m = 0, k = 0;
    for (let j = top; j <= ny; j++) for (let i = 1; i <= nx; i++) { m += c[i + j * N]; k++; }
    m /= k;
    for (let j = top; j <= ny; j++) for (let i = 1; i <= nx; i++) { const o = i + j * N; v[o] = v[o] * 0.996 + (c[o] - m) * 0.09 * dt; u[o] *= 0.996; }
    if (drop) {
      const x0 = (nx + 1) / 2 + drop.x;
      for (let j = top; j < Math.min(ny, top + 4); j++) for (let i = Math.floor(x0 - 2); i <= x0 + 2; i++) { const o = i + j * N, f = clamp(rate, 0, 1); c[o] += (cin - c[o]) * 0.5 * f; v[o] += (1.1 * f + 0.25) * dt; u[o] += (Math.random() - 0.5) * 0.5; }
    }
    for (const s of stir) for (let j = top; j <= ny; j++) for (let i = 1; i <= nx; i++) { const g = Math.exp(-((i - s.x) ** 2 + (j - s.y) ** 2) / s.r); if (g > 0.02) { const o = i + j * N; u[o] += s.u * g; v[o] += s.v * g; } }
    for (let j = top; j <= ny; j++) for (let i = 1; i <= nx; i++) { const o = i + j * N; u[o] = clamp(u[o], -5, 5); v[o] = clamp(v[o], -5, 5); }
    this.edge(u, -1, 1); this.edge(v, 1, -1);
    for (let j = top; j <= ny; j++) for (let i = 1; i <= nx; i++) { const o = i + j * N; d[o] = 0.5 * (u[o + 1] - u[o - 1] + v[o + N] - v[o - N]); }
    for (let r = 0; r < 14; r++) { this.edge(p, 1, 1); for (let j = top; j <= ny; j++) for (let i = 1; i <= nx; i++) { const o = i + j * N; p[o] = (p[o - 1] + p[o + 1] + p[o - N] + p[o + N] - d[o]) / 4; } }
    this.edge(p, 1, 1);
    for (let j = top; j <= ny; j++) for (let i = 1; i <= nx; i++) { const o = i + j * N; u[o] -= 0.5 * (p[o + 1] - p[o - 1]); v[o] -= 0.5 * (p[o + N] - p[o - N]); }
    this.carry(c, 1, 1, dt); this.carry(u, -1, 1, dt); this.carry(v, 1, -1, dt);
  }
  paint() {
    const { nx, ny, N, top, c, path, px } = this, q = px.data;
    for (let j = 1; j <= ny; j++) for (let i = 1; i <= nx; i++) {
      const o = (i - 1 + (j - 1) * nx) * 4, s = c[i + Math.max(j, Math.min(top, ny)) * N] * path[i];
      q[o] = 255 * Math.exp(-K[0] * s); q[o + 1] = 252 * Math.exp(-K[1] * s); q[o + 2] = 246 * Math.exp(-K[2] * s); q[o + 3] = 255;
    }
    this.x.putImageData(px, 0, 0);
    return this.img;
  }
}

export function mount(root, k) {
  const { esc } = k, title = "Atlas Shrikhand", text = "Atlas Gabarito";
  root.innerHTML = `<style>${CSS}</style><section class="hero"><div class="stage"><div class="lead"><h1>Reading the brewer</h1><div class="clock" style="--f:0">0:00</div><p></p></div><div class="view"><canvas aria-label="Cross-section of the brewer"></canvas></div><div class="now"><b></b><p></p><dl></dl></div><div class="stir"><button>Stir the glass</button><p>Step times come from the brewer. The liquid is simulated. Drag through the glass to move it.</p></div></div>
<div class="deck"><button class="go">Play</button><div class="dial"><canvas></canvas><input name="time" type="range" min="0" max="1" step="any" value="0" aria-label="Time in the brew"></div><div class="picks" role="group" aria-label="Brews"></div></div></section>
<div class="body"><section class="make"><div class="head"><div><h2>Try the next one dry</h2><p>Choose a recipe and watch it run above before you spend a bean.</p></div><div class="amt"><label for="amt"><span>Water</span><output></output></label><input id="amt" name="water" type="range" min="150" max="1500" step="10" value="450"></div></div><div class="keys"><div>Water temperature, pour by pour</div><div>Recipe</div><div>Grinder</div><div>Coffee</div><div>Time</div></div><div class="rows"></div><p class="fine"></p></section>
<section class="dialin" hidden><h2>Your beans on the grinder</h2><p>Read from the numbers in your recipe names. Left is finer, right is coarser. A bigger dot means more brews.</p><div class="wide"><canvas></canvas></div></section>
<section class="buzz"><div class="head"><div><h2></h2><p class="why"></p></div><div class="opts"><div class="seg" role="group" aria-label="Your share">${[["1", "All of it"], ["0.5", "Half"], ["0.33", "A third"]].map(([v, t]) => `<button data-share="${v}">${t}</button>`).join("")}</div><label>Bed at <select name="bed">${[20, 21, 22, 23, 24, 25].map((h) => `<option value="${h}">${h % 12 || 12} ${h < 24 ? "PM" : "AM"}</option>`).join("")}</select></label></div></div><div class="wide"><canvas tabindex="0" role="slider" aria-label="Time of the next brew"></canvas></div><p class="fine">An estimate, not medical advice: 10 mg of caffeine for each gram of coffee, 0.3 mg for decaf, half gone every 5 hours. People differ a lot, from 2 to 10 hours.</p></section>
<section class="marks"><h2></h2><p></p><div class="wide"><canvas></canvas></div></section></div>`;
  const $ = (s) => root.querySelector(s);
  const cv = $(".view canvas"), dc = $(".dial canvas"), input = $(".dial input"), go = $(".go"), amt = $("#amt"), clock = $(".clock");
  const store = (key, v) => { try { return v === undefined ? localStorage.getItem("bloom-" + key) : localStorage.setItem("bloom-" + key, v); } catch { return null; } };
  let recipes = [], brews = [], rings = [], cur = null, m = null, t = 0, play = false, live = false, W = 0, H = 0, s = 1, cx = 0, oy = 0;
  let share = +(store("share") || 1), bed = +(store("bed") || 23), ghost = null, seen = true, awake = 0, kinds = "", ringHits = [];
  const glass = new Glass(92, 84), stir = [], drops = [], bubbles = [];
  const grains = Array.from({ length: 1500 }, (_, i) => ({ x: rnd(i), y: rnd(i + 5000), r: 1.5 + rnd(i + 9000) * 1.9, a: rnd(i + 700) * 6.3, z: rnd(i + 3300), k: i % 3 })).sort((a, b) => a.y - b.y);
  const fellow = (service, service_data = {}) => k.ws({ type: "call_service", domain: "fellow", service, service_data, return_response: true }).then((r) => r.response);
  const recipe = (name) => recipes.find((r) => r.title === name) || recipes.find((r) => clean(r.title) === clean(name || ""));
  const toMl = (v) => { const u = k.attr(ID + "last_brew_volume", "unit_of_measurement") || ""; return /gal/i.test(u) ? v * 3785.41 : /oz/i.test(u) ? v * 29.5735 : /^l$/i.test(u) ? v * 1000 : u || v > 100 ? v : v * 29.5735; }; // no unit while the sensor is away: a brew is 5 to 51 fl oz, or 150 ml and up

  // ---- reading the brewer ----
  const NAMES = (p) => (p === "bloom" ? "Bloom" : p === "drip_finish" ? "Drip down" : p.startsWith("pulse_") ? `Pulse ${p.slice(6)}` : "Pour");
  async function records() {
    const ids = ["brew_phase", "current_profile", "last_brew_volume", "basket"].map((x) => ID + x).concat("binary_sensor.aiden_lid");
    const h = await k.history(ids, Date.now() - 14 * k.DAY);
    const [ph, pr, vo, ba, li] = ids.map((i) => (h[i] || []).map((x) => ({ s: x.s, t: (x.lc || x.lu) * 1000, u: x.lu * 1000 })));
    const before = (a, time) => a.filter((x) => x.u <= time && !/^un(known|available)$/.test(x.s)).at(-1)?.s;
    const list = []; let b = null;
    for (const x of ph) {
      const busy = /^(bloom|pulse_|drip_finish|brewing|paused)/.test(x.s);
      if (b) { b.raw.at(-1).t1 = x.u; if (!busy) { if (x.s === "idle") { b.end = x.u; list.push(b); } b = null; } }
      if (busy) { if (!b) b = { t: x.u, raw: [] }; b.raw.push({ p: x.s, t0: x.u }); }
    }
    if (b && k.st("binary_sensor.aiden_brewing") === "on") list.push(b);
    return list.filter((q) => !q.end || (q.end - q.t > 9e4 && q.raw.length > 1)).map((q) => {
      const name = before(pr, q.t + 3e4) || "", r = recipe(name), ml = Math.round(toMl(+before(vo, (q.end || q.t) + 6e4)) || r?.lastGBQuantity || 450);
      const plan = steps(r || BASE, ml), dose = ml / (r?.ratio || 16);
      const got = q.raw.map((x, i) => {
        const kind = NAMES(x.p), like = plan.find((y) => y.kind === kind) || {}, t1 = x.t1 ? (x.t1 - q.t) / 1000 : null;
        return { kind, t0: (x.t0 - q.t) / 1000, t1, ml: like.ml || 0, temp: r ? like.temp : null, pour: like.ml ? like.ml / FLOW : 0, open: !x.t1, i };
      });
      const open = got.at(-1);
      if (open.t1 == null) {
        const i = plan.findIndex((y) => y.kind === open.kind), len = i < 0 ? 60 : plan[i].t1 - plan[i].t0;
        open.t1 = Math.max(open.t0 + len, (Date.now() - q.t) / 1000 + 1);
        let e = open.t1; if (i >= 0) for (const y of plan.slice(i + 1)) { got.push({ ...y, t0: e, t1: e + y.t1 - y.t0 }); e += y.t1 - y.t0; }
      }
      const lack = ml - got.reduce((a, x) => a + x.ml, 0), pours = got.filter((x) => x.kind !== "Drip down");
      if (Math.abs(lack) > 2 && pours.length) { const p = pours.at(-1); p.ml = Math.max(0, p.ml + lack); }
      pours.forEach((p) => (p.pour = clamp(p.ml / FLOW, 1, p.t1 - p.t0)));
      const out = q.end && ba.find((x) => x.s === "Missing" && x.t > q.end - 5e3 && x.t < q.end + 72e5), back = out && ba.find((x) => x.s !== "Missing" && x.t > out.t);
      const lid = li.filter((x) => x.s === "on" && x.t < q.t + 5e3 && x.t > q.t - 9e5).at(-1);
      return { id: "b" + q.t, t: q.t, end: q.end, name: clean(name) || "Unknown recipe", full: name, r, ml, dose, list: got, live: !q.end, out: out?.t, back: back?.t, lid: lid?.t };
    }).reverse();
  }
  const BASE = { ratio: 16, bloomEnabled: true, bloomRatio: 2, bloomDuration: 30, ssPulsesEnabled: true, ssPulsesNumber: 3, ssPulsesInterval: 23, batchPulsesEnabled: true, batchPulsesNumber: 1 };

  // ---- choosing what to watch ----
  const part = (time) => { const h = k.local(time).hour; return h < 5 ? "night" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night"; };
  const day = (time) => { const a = k.local(time).key, now = Date.now(); return a === k.local(now).key ? `This ${part(time)}` : a === k.local(now - k.DAY).key ? `Yesterday ${part(time)}` : now - time < 6 * k.DAY ? `${k.weekday(time)} ${part(time)}` : `${k.fmt(time, { weekday: "short" })}, ${k.date(time)}`; };
  function watch(b, start = true) {
    cur = b; live = !!b.live; m = brew(b.list, b.ml, isWater(b.full) ? 0.01 : b.dose);
    m.top = Math.max(1, m.out[m.n - 1]);
    drops.length = bubbles.length = 0;
    $("h1").textContent = b.name;
    const cup = Math.round(m.out[m.n - 1] / 10) * 10;
    $(".lead p").textContent = `${b.t ? `${day(b.t)}, ${k.time(b.t)}. ` : "A dry run, not a real brew. "}${isWater(b.full) ? `${b.ml} ml of water, no coffee.` : `${b.dose.toFixed(0)} g of coffee and ${b.ml} ml of water. About ${cup} ml reaches the cup. The grounds keep the rest.`}`;
    input.max = m.dur;
    jump(live ? (Date.now() - b.t) / 1000 : k.calm || !start ? m.dur : 0); play = start && !k.calm && !live; kinds = "";
    go.textContent = play ? "Pause" : "Play"; go.hidden = live;
    marks(); dial(); wake();
  }
  function marks() {
    $(".picks").innerHTML = brews.map((b) => `<button data-b="${b.id}" aria-pressed="${cur?.id === b.id}">${b.live ? "Brewing now" : day(b.t)}</button>`).join("");
    root.querySelectorAll(".row").forEach((r) => r.setAttribute("aria-pressed", cur?.rid === r.dataset.r));
  }
  function jump(v) {
    t = clamp(v, 0, m.dur); input.value = t; drops.length = 0;
    const o = at(m, "out", t), mean = strength(t);
    glass.fill(level(t), (f) => { let i = 0; while (i < m.n - 1 && m.out[i] < o * f) i++; return m.c[i] * 0.4 + mean * 0.6; });
    wake();
  }
  const level = (time) => (at(m, "out", time) / Math.max(400, m.top)) * 0.86;
  function strength(time) { let a = 0, b = 0; for (let i = 0; i < Math.min(m.n, time / m.dt); i++) { a += m.q[i] * m.c[i]; b += m.q[i]; } return b ? a / b : 0; }
  const wake = () => (awake = performance.now() + 7000);
  function readout() {
    const f = t / m.dur, st = cur.list.find((x) => t < x.t1) || cur.list.at(-1), done = t >= m.dur - 0.05;
    clock.textContent = mmss(t); clock.style.setProperty("--f", (at(m, "out", t) / m.top).toFixed(3));
    const key = `${cur.id}${done ? "done" : st.kind}${at(m, "on", t) > 0.5}`;
    if (key !== kinds) {
      kinds = key;
      const water = isWater(cur.full), pour = at(m, "on", t) > 0.5, temp = st.temp ? `${st.temp}°C` : "";
      $(".now b").textContent = done ? "Done" : st.kind;
      $(".now p").textContent = done ? after() : st.kind === "Bloom" ? (pour ? `${Math.round(st.ml)} ml wets the grounds${temp ? ` at ${temp}` : ""}.` : "The pump waits. Gas leaves the coffee, and the bed swells.") : st.kind === "Drip down" ? "The pump is off. The rest drains through." : pour ? `${Math.round(st.ml)} ml of fresh water${temp ? ` at ${temp}` : ""}.` : water ? "The water drains." : "A pause, so the water can draw down.";
    }
    $(".now dl").innerHTML = [["Poured", `${Math.round(at(m, "in", t))} ml`], ["In the glass", `${Math.round(at(m, "out", t))} ml`]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("");
    input.setAttribute("aria-valuetext", `${mmss(t)}, ${st.kind}`);
    return f;
  }
  const span = (ms) => { const q = Math.round(ms / 1000); return q < 90 ? `${q} seconds` : `${Math.round(q / 60)} minutes`; };
  function after() {
    if (!cur.end) return cur.live ? "Take it while it is hot." : "That is the whole recipe. Change the water below and run it again.";
    const a = [];
    if (cur.lid) a.push(`You opened the lid ${span(cur.t - cur.lid)} before the first drop.`);
    if (cur.out) a.push(`The basket came out ${span(Math.max(1e3, cur.out - cur.end))} after the last one${cur.back ? `, and was back in ${span(cur.back - cur.out)}` : ""}.`);
    return a.join(" ") || "The brewer did not note what happened next.";
  }

  // ---- the brewer, in units: 0 at the top, 640 at the bottom ----
  const X = (v) => cx + v * s, Y = (v) => oy + v * s;
  const B = { top: 104, bot: 268, w0: 118, w1: 74 }; // basket: half widths at the top and bottom
  const G = { x: 134, top: 352, bot: 606 }; // glass
  const half = (y) => B.w1 + ((B.bot - y) / (B.bot - B.top)) * (B.w0 - B.w1);
  const shell = (x) => { x.beginPath(); x.moveTo(X(-G.x + 26), Y(G.top - 14)); x.quadraticCurveTo(X(-G.x + 24), Y(G.top + 14), X(-G.x), Y(G.top + 46)); x.lineTo(X(-G.x), Y(G.bot - 34)); x.quadraticCurveTo(X(-G.x), Y(G.bot), X(-G.x + 34), Y(G.bot)); x.lineTo(X(G.x - 34), Y(G.bot)); x.quadraticCurveTo(X(G.x), Y(G.bot), X(G.x), Y(G.bot - 34)); x.lineTo(X(G.x), Y(G.top + 46)); x.quadraticCurveTo(X(G.x - 24), Y(G.top + 14), X(G.x - 26), Y(G.top - 14)); };
  let layer = null; // still parts, drawn once per size
  function still() {
    layer = document.createElement("canvas");
    const x = k.canvas(layer, W, H);
    x.lineJoin = x.lineCap = "round";
    // Shower head and pipe.
    const steel = x.createLinearGradient(X(-92), 0, X(92), 0);
    [[0, "#8fa2aa"], [0.18, "#f4f8f9"], [0.5, "#b9c7cd"], [0.85, "#eef3f5"], [1, "#7f929a"]].forEach(([p, c]) => steel.addColorStop(p, c));
    x.fillStyle = steel; x.fillRect(X(-11), -10, 22 * s, Y(34) + 10);
    x.beginPath(); x.roundRect(X(-92), Y(32), 184 * s, 17 * s, 6 * s); x.fill();
    x.strokeStyle = "#6f838b"; x.lineWidth = 1.2; x.stroke();
    // Basket walls.
    x.strokeStyle = "#8ea3ac"; x.lineWidth = 5 * s;
    x.beginPath(); x.moveTo(X(-B.w0 - 14), Y(B.top - 6)); x.lineTo(X(-B.w0 - 4), Y(B.top - 6)); x.lineTo(X(-B.w1 - 4), Y(B.bot + 5)); x.lineTo(X(-14), Y(B.bot + 13)); x.lineTo(X(-7), Y(B.bot + 32));
    x.moveTo(X(B.w0 + 14), Y(B.top - 6)); x.lineTo(X(B.w0 + 4), Y(B.top - 6)); x.lineTo(X(B.w1 + 4), Y(B.bot + 5)); x.lineTo(X(14), Y(B.bot + 13)); x.lineTo(X(7), Y(B.bot + 32)); x.stroke();
    // Paper filter.
    x.strokeStyle = "#c9b79f"; x.lineWidth = 2 * s; x.beginPath(); x.moveTo(X(-B.w0 + 2), Y(B.top + 2)); x.lineTo(X(-B.w1), Y(B.bot)); x.lineTo(X(B.w1), Y(B.bot)); x.lineTo(X(B.w0 - 2), Y(B.top + 2)); x.stroke();
    // Base line under the glass.
    x.fillStyle = "#b8c8ce"; x.beginPath(); x.ellipse(X(0), Y(G.bot + 9), 168 * s, 7 * s, 0, 0, 7); x.fill();
  }
  function draw(now, dt) {
    const x = cv.getContext("2d"), dose = isWater(cur.full) ? 0 : cur.dose;
    x.clearRect(0, 0, W, H);
    const on = at(m, "on", t) > 0.5, W0 = at(m, "bed", t), q = at(m, "q", t), c = at(m, "c", t), swell = at(m, "swell", t), tick = now / 1000;
    x.drawImage(layer, 0, 0, W, H);
    // Bed height follows the dose; it swells while gas leaves.
    const bh = dose ? clamp(26 + dose * 1.45, 30, 118) * (1 + 0.26 * swell) : 0, free = Math.max(0, W0 - HOLD * dose * 0.72), lh = Math.min(B.bot - B.top - bh - 6, free * 0.62);
    const bedTop = B.bot - bh, surf = bedTop - Math.max(0, lh);
    if (lh > 0.6) {
      const g = x.createLinearGradient(0, Y(surf), 0, Y(B.bot));
      g.addColorStop(0, dose ? rgb(0.35 + c * 0.32, 0.88) : "rgba(120,190,226,.55)"); g.addColorStop(1, dose ? rgb(0.7 + c * 0.55, 0.95) : "rgba(90,170,215,.65)");
      x.fillStyle = g; x.beginPath(); x.moveTo(X(-half(surf)), Y(surf));
      for (let i = 0; i <= 24; i++) { const u = -1 + i / 12; x.lineTo(X(u * half(surf)), Y(surf + (on ? Math.sin(u * 9 + tick * 9) * 1.5 + Math.sin(u * 23 - tick * 13) : Math.sin(u * 5 + tick * 2) * 0.4))); }
      x.lineTo(X(B.w1), Y(B.bot)); x.lineTo(X(-B.w1), Y(B.bot)); x.fill();
    }
    // Grounds: dry ones are pale, and the wet line moves down as water arrives.
    if (dose) {
      const front = clamp(W0 / (dose * 1.7), 0, 1), lift = on && lh > 4 ? 1 : clamp(lh / 60, 0, 0.35), n = Math.round(clamp(dose * 34, 500, 1500)), step = grains.length / n;
      const paths = Array.from({ length: 6 }, () => new Path2D());
      const back = x.createLinearGradient(0, Y(bedTop), 0, Y(B.bot));
      back.addColorStop(0, front > 0 ? "#3a1b0f" : "#8a5a3b"); back.addColorStop(clamp(front, 0.001, 0.98), front > 0 ? "#34170c" : "#8a5a3b"); back.addColorStop(clamp(front + 0.02, 0.02, 1), front >= 1 ? "#34170c" : "#8a5a3b");
      x.fillStyle = back; x.beginPath(); x.moveTo(X(-half(bedTop) + 1), Y(bedTop + 3)); x.lineTo(X(half(bedTop) - 1), Y(bedTop + 3)); x.lineTo(X(B.w1 - 1), Y(B.bot - 1)); x.lineTo(X(-B.w1 + 1), Y(B.bot - 1)); x.fill();
      for (let i = 0; i < n; i++) {
        const g = grains[Math.floor(i * step)];
        let y = bedTop + g.y * bh, u = g.x * 2 - 1, a = g.a;
        if (g.y < 0.2 && lift) { const up = (1 - g.y / 0.2) * g.z * lift; y -= up * Math.max(3, lh * 0.9) * (0.6 + 0.4 * Math.sin(tick * (2 + g.z * 3) + g.a * 5)); u += Math.sin(tick * (1.4 + g.z * 2) + g.a * 9) * 0.05 * lift; a += tick * lift * (g.z - 0.5) * 5; }
        y += Math.sin(g.a * 7) * 1.2;
        const wx = X(clamp(u, -0.985, 0.985) * half(Math.min(y, B.bot))), wy = Y(y), r = g.r * s, ca = Math.cos(a) * r, sa = Math.sin(a) * r, p = paths[g.k + (g.y < front ? 0 : 3)];
        p.moveTo(wx + ca, wy + sa); p.lineTo(wx - sa * 0.8, wy + ca * 0.8); p.lineTo(wx - ca * 0.9, wy - sa * 0.9); p.lineTo(wx + sa * 0.7, wy - ca * 0.7); p.closePath();
      }
      ["#1f0d06", "#4a2413", "#6b3a20", "#7a4a2c", "#a4704a", "#c08d63"].forEach((col, i) => { x.fillStyle = col; x.fill(paths[i]); });
    }
    // Gas bubbles.
    if (dose && swell > 0.12 && W0 > dose * 0.6 && bubbles.length < 90 && Math.random() < swell * dt * 34) bubbles.push({ x: (Math.random() * 2 - 1) * 0.9, y: bedTop + bh * 0.25 * Math.random(), r: 1 + Math.random() ** 2 * 5.5, pop: 0 });
    x.lineWidth = 1.1;
    for (let i = bubbles.length - 1; i >= 0; i--) {
      const b = bubbles[i], line = Math.min(surf, bedTop + 1);
      if (b.y > line) b.y -= dt * (14 + b.r * 7); else { b.y = line; b.pop += dt * (0.7 + 2 / b.r); }
      if (b.pop > 1) { bubbles.splice(i, 1); continue; }
      const r = b.r * (1 + b.pop * 0.7) * s, px = X(b.x * half(b.y)), py = Y(b.y);
      x.fillStyle = `rgba(214,160,104,${0.5 * (1 - b.pop)})`; x.strokeStyle = `rgba(255,236,205,${0.9 * (1 - b.pop)})`;
      x.beginPath(); x.arc(px, py, r, b.pop ? Math.PI : 0, b.pop ? 0 : 7); x.fill(); x.stroke();
    }
    // Water from the shower head.
    if (on) for (let i = 0; i < 9; i++) {
      const u = -80 + i * 20, y1 = Math.min(surf, bedTop) + 2, g = x.createLinearGradient(0, Y(48), 0, Y(y1));
      g.addColorStop(0, "rgba(47,149,207,.75)"); g.addColorStop(1, "rgba(47,149,207,.35)"); x.strokeStyle = g; x.lineWidth = (2.1 + Math.sin(tick * 17 + i * 2) * 0.5) * s;
      x.beginPath(); x.moveTo(X(u), Y(49)); x.quadraticCurveTo(X(u + Math.sin(tick * 7 + i) * 1.5), Y((49 + y1) / 2), X(u + Math.sin(tick * 11 + i * 1.7) * 2), Y(y1)); x.stroke();
      x.strokeStyle = "rgba(47,149,207,.45)"; x.lineWidth = 1.2 * s; const e = (tick * 2.3 + i * 0.37) % 1;
      x.beginPath(); x.ellipse(X(u), Y(y1), (3 + e * 11) * s, (1 + e * 2.6) * s, 0, 0, 7); x.globalAlpha = 1 - e; x.stroke(); x.globalAlpha = 1;
    }
    // Coffee in the glass.
    const lv = level(t), y0 = G.bot - lv * (G.bot - G.top), col = dose ? rgb(0.25 + c * 0.5) : "rgba(90,170,215,.8)";
    shell(x); x.fillStyle = "rgba(255,255,255,.55)"; x.fill();
    if (lv > 0.002) {
      x.save(); shell(x); x.clip();
      x.beginPath(); x.moveTo(X(-G.x), Y(G.bot + 2));
      const w = clamp(q * 0.5, 0, 1.4);
      for (let i = 0; i <= 30; i++) { const u = -1 + i / 15; x.lineTo(X(u * G.x), Y(y0 + Math.sin(u * 14 - tick * 8) * w * Math.exp(-Math.abs(u) * 2))); }
      x.lineTo(X(G.x), Y(G.bot + 2)); x.clip();
      x.imageSmoothingQuality = "high";
      if (dose) x.drawImage(glass.paint(), X(-G.x), Y(G.top), G.x * 2 * s, (G.bot - G.top) * s); else { x.fillStyle = "rgba(120,190,226,.5)"; x.fillRect(X(-G.x), Y(G.top), G.x * 2 * s, (G.bot - G.top) * s); }
      const gl = x.createLinearGradient(0, Y(y0), 0, Y(y0 + 9)); gl.addColorStop(0, "rgba(255,226,180,.75)"); gl.addColorStop(1, "rgba(255,226,180,0)"); x.fillStyle = gl; x.fillRect(X(-G.x), Y(y0 - 3), G.x * 2 * s, 12 * s);
      x.restore();
    }
    // Falling coffee: a stream when it runs, drops when it slows.
    const from = B.bot + 32, end = lv > 0.002 ? y0 : G.bot - 2;
    if (q > 1.4) { x.strokeStyle = col; x.lineWidth = (2 + q * 0.75) * s; x.beginPath(); x.moveTo(X(0), Y(from)); x.quadraticCurveTo(X(Math.sin(tick * 5) * 1.4), Y((from + end) / 2), X(Math.sin(tick * 7) * 1.8), Y(end)); x.stroke(); }
    else if (q > 0.03 && Math.random() < dt * (2 + q * 9)) drops.push({ y: from, v: 20 });
    x.fillStyle = col;
    for (let i = drops.length - 1; i >= 0; i--) { const d = drops[i]; d.v += 900 * dt; d.y += d.v * dt; if (d.y > end) { drops.splice(i, 1); glass.hit = 7; continue; } x.beginPath(); x.ellipse(X(0), Y(d.y), 3 * s, (3.6 + d.v * 0.006) * s, 0, 0, 7); x.fill(); }
    // Glass outline and shine.
    x.lineWidth = 3.4 * s; x.strokeStyle = "#9db1ba"; shell(x); x.stroke();
    x.strokeStyle = "rgba(255,255,255,.75)"; x.lineWidth = 6 * s; x.lineCap = "round"; x.beginPath(); x.moveTo(X(-G.x + 15), Y(G.top + 66)); x.lineTo(X(-G.x + 15), Y(G.bot - 52)); x.stroke();
    if (W > 700) {
      x.font = `600 ${Math.max(14, 14 * s)}px "${text}"`; x.fillStyle = "#4d3b34"; x.textAlign = "left";
      const st = cur.list.find((z) => t < z.t1);
      if (on && st?.temp) { x.fillStyle = "#0f6ea8"; x.fillText(`${st.temp}°C`, X(104), Y(46)); }
      if (dose) { x.fillStyle = "#4d3b34"; x.fillText(`${dose.toFixed(0)} g`, X(B.w0 + 22), Y(bedTop + bh / 2)); }
    }
  }
  let last = 0;
  k.frame((now) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!m || !W || !seen || (!play && !live && now > awake)) return;
    if (play) { t = Math.min(m.dur, t + dt * 8); input.value = t; wake(); if (t >= m.dur) { play = false; go.textContent = "Play again"; } }
    if (live) { t = Math.min(m.dur, (Date.now() - cur.t) / 1000); input.value = t; }
    const q = at(m, "q", t), c = at(m, "c", t), pouring = q > 1.4;
    if (glass.hit) glass.hit--;
    glass.step(level(t), pouring || glass.hit ? { x: Math.sin(now / 340) * 1.2 } : null, c * 1.15, pouring ? q / 4 : 0.35, stir.map((z) => z(now)).filter(Boolean), Math.min(1.3, dt * 60));
    for (let i = stir.length - 1; i >= 0; i--) if (stir[i].over) stir.splice(i, 1);
    draw(now, dt); readout(); dial();
  });
  new IntersectionObserver((e) => { seen = e[0].isIntersecting; if (seen) wake(); }).observe($(".stage"));

  // ---- timeline ----
  let dialKey = "", dialBase = null;
  function dial() {
    const w = dc.clientWidth, h = 104; if (!w || !m) return;
    const key = `${cur.id}|${cur.ml}|${w}|${m.dur}`, bot = h - 24;
    if (key !== dialKey) {
      dialKey = key; dialBase = document.createElement("canvas");
      const x = k.canvas(dialBase, w, h), Xt = (v) => (v / m.dur) * w, Yv = (v) => bot - (v / cur.ml) * (bot - 8);
      cur.list.forEach((z, i) => {
        x.fillStyle = i % 2 ? "#ffffff80" : "#ffffffd9"; x.fillRect(Xt(z.t0), 0, Xt(z.t1) - Xt(z.t0) - 2, bot);
        x.fillStyle = INK; x.font = `600 15px "${text}"`; const wide = Xt(z.t1) - Xt(z.t0);
        const full = `${z.kind}${z.temp ? `, ${z.temp}°C` : ""}`, name = x.measureText(full).width < wide - 6 ? full : x.measureText(z.kind).width < wide - 4 ? z.kind : z.kind.replace("Pulse ", "").replace("Drip down", "Drip"); x.fillText(name, Xt(z.t0) + 1, h - 5);
      });
      const area = (arr) => { x.beginPath(); x.moveTo(0, bot); for (let i = 0; i < m.n; i++) x.lineTo(Xt(i * m.dt), Yv(arr[i])); x.lineTo(w, bot); };
      area(m.in); x.fillStyle = "rgba(47,149,207,.2)"; x.fill();
      const g = x.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 20; i++) g.addColorStop(i / 20, isWater(cur.full) ? "#7bbde0" : rgb(0.3 + m.c[Math.floor((i / 20) * (m.n - 1))] * 0.5)); area(m.out); x.fillStyle = g; x.fill();
      x.strokeStyle = WATER; x.lineWidth = 2.5; x.beginPath(); for (let i = 0; i < m.n; i++) x.lineTo(Xt(i * m.dt), Yv(m.in[i])); x.stroke();
      if (w > 620) { x.fillStyle = "#0f6ea8"; x.textAlign = "right"; const z = cur.list.at(-2); if (z?.pour && cur.list.length > 2) x.fillText("Water poured", Xt(z.t0) - 8, Yv(at(m, "in", z.t0)) - 9); x.fillStyle = "#fff"; x.fillText("Coffee in the glass", w - 12, bot - 12); }
    }
    const x = k.canvas(dc, w, h); x.drawImage(dialBase, 0, 0, w, h);
    const px = clamp((t / m.dur) * w, 2, w - 2); x.fillStyle = INK; x.fillRect(px - 2, 0, 4, bot); x.beginPath(); x.arc(px, 7, 7, 0, 7); x.fill();
  }

  // ---- recipes ----
  const advent = (r) => { const d = +(r.title.match(/^Day (\d+)\b/) || [])[1], n = k.local(Date.now()); return d && n.month.endsWith("-12") ? d - n.day : null; };
  const uses = () => k.attr(ID + "current_profile", "profile_usage_stats") || {};
  function shelf() {
    const ml = +amt.value, one = ml <= 450, u = uses(), total = Object.values(u).reduce((a, b) => a + b, 0);
    $(".amt output").textContent = `${ml} ml, ${one ? "single basket" : "batch basket"}`;
    const list = recipes.filter((r) => r.ssPulsesNumber || r.batchPulsesNumber).map((r) => ({ r, n: Object.entries(u).reduce((a, [q, c]) => a + (clean(q) === clean(r.title) ? c : 0), 0), d: advent(r) }));
    list.sort((a, b) => (b.d === 0) - (a.d === 0) || (b.d === 1) - (a.d === 1) || (b.r.lastUsedTime || 0) - (a.r.lastUsedTime || 0) || b.n - a.n || a.r.title.localeCompare(b.r.title));
    const longest = Math.max(...list.map(({ r }) => steps(r, ml).at(-1).t1));
    $(".rows").innerHTML = list.map(({ r, n, d }) => {
      const st = steps(r, ml), g = grind(r.title), set = one ? g.single : g.batch, dur = st.at(-1).t1;
      const bars = st.filter((z) => z.temp).map((z) => { const x0 = (z.t0 / longest) * 190, w = Math.max(2, ((z.t1 - z.t0) / longest) * 190 - 2), h = clamp((z.temp - 78) / 22, 0.08, 1) * 28; return `<rect x="${x0}" y="${46 - h}" width="${w}" height="${h}" fill="${isWater(r.title) ? "#9bcbe6" : WATER}" opacity="${0.45 + 0.55 * clamp((z.temp - 82) / 17, 0, 1)}"/>${w > 24 ? `<text x="${x0}" y="${42 - h}" font-size="12.5" font-weight="600" fill="currentColor">${z.temp}°</text>` : ""}`; }).join("");
      const last = r.lastUsedTime ? `Last used ${k.date(r.lastUsedTime * 1000)}` : "";
      const note = d === 0 ? "This is today’s advent coffee" : d === 1 ? "Tomorrow’s advent coffee" : n ? `${n} of ${total} brews${last ? `. ${last}` : ""}` : last ? last : r.folder === "Fellow" ? "Came with the brewer" : "Not brewed yet";
      return `<button class="row" data-r="${esc(r.id)}" aria-pressed="${cur?.rid === r.id}"><svg viewBox="0 0 190 46" preserveAspectRatio="xMinYMax meet" role="img" aria-label="${st.filter((z) => z.temp).map((z) => `${z.kind} ${z.temp} degrees`).join(", ")}">${bars}</svg><div><strong>${esc(clean(r.title))}</strong><small>${note}</small></div><span>${set ? set.toFixed(1) : "<small>No note</small>"}</span><span>${isWater(r.title) ? "None" : (ml / r.ratio).toFixed(0) + " g"}</span><span>${mmss(dur)}</span></button>`;
    }).join("");
    const cold = recipes.filter((r) => !r.ssPulsesNumber && !r.batchPulsesNumber).map((r) => clean(r.title));
    $(".make .fine").textContent = `Times are worked out from the pour rate the brewer showed in your own brews.${cold.length ? ` ${cold.join(" and ")} has no pour steps, so it is not here.` : ""}`;
  }
  const dry = (r, start) => watch({ id: "r" + r.id, rid: r.id, full: r.title, name: clean(r.title), r, ml: +amt.value, dose: +amt.value / r.ratio, list: steps(r, +amt.value) }, start);

  // ---- grinder ----
  function ruler() {
    const by = new Map();
    for (const q of [...recipes.map((r) => r.title), ...Object.keys(uses())]) { const g = grind(q).single, name = clean(q); if (!g) continue; const o = by.get(name) || { name, g, n: 0 }; o.n += uses()[q] || 0; by.set(name, o); }
    const list = [...by.values()].sort((a, b) => a.g - b.g), box = $(".dialin"), c = box.querySelector("canvas");
    box.hidden = list.length < 2; if (box.hidden) return;
    const w = c.clientWidth; if (!w) return;
    const lo = Math.floor(list[0].g - 0.6), hi = Math.ceil(list.at(-1).g + 0.6), Xg = (v) => 10 + ((v - lo) / (hi - lo)) * (w - 20), probe = c.getContext("2d");
    probe.font = `700 16px "${text}"`;
    const lanes = [], slim = w < 620, step = slim ? 60 : 44;
    if (slim) for (const o of list) { o.x = Xg(o.g); o.r = 6 + Math.sqrt(o.n) * 3; o.label = `${o.name}, ${o.g.toFixed(1)}`; o.w = Math.min(probe.measureText(o.label).width, w - 4); o.tx = clamp(o.x - o.w / 2, 0, w - o.w); const a = Math.min(o.tx, o.x - o.r), b = Math.max(o.tx + o.w, o.x + o.r); let i = 0; while (lanes[i]?.some(([p, q]) => a < q + 12 && b > p - 12)) i++; (lanes[i] ||= []).push([a, b]); o.lane = i; }
    else for (const o of list) { o.x = Xg(o.g); o.r = 7 + Math.sqrt(o.n) * 4; o.label = `${o.name}, ${o.g.toFixed(1)}`; o.w = Math.min(probe.measureText(o.label).width, w * 0.7); o.right = o.x + o.r + 8 + o.w < w; const a = o.right ? o.x - o.r : o.x - o.r - 8 - o.w, b = a + o.r * 2 + 10 + o.w; let i = 0; while (lanes[i]?.some(([p, q]) => a < q + 14 && b > p - 14)) i++; (lanes[i] ||= []).push([a, b]); o.lane = i; }
    const band = 62, h = lanes.length * step + band + 34; c.style.height = h + "px";
    const x = k.canvas(c, w, h), y0 = lanes.length * step + 6;
    for (let i = 0; i < w * 1.5; i++) { const px = rnd(i + 40) * w, f = px / w, r = (0.8 + f * 5.2) * (0.7 + rnd(i + 900) * 0.6); if (rnd(i + 77) > 1.05 - f * 0.72 && r > 2) continue; const py = y0 + r + rnd(i + 333) * (band - 2 * r), a = rnd(i) * 6.3; x.fillStyle = ["#3c1a0e", "#5b2d18", "#7d4527"][i % 3]; x.beginPath(); for (let q = 0; q < 6; q++) x.lineTo(px + Math.cos(a + q) * r * (0.75 + rnd(i * 7 + q) * 0.4), py + Math.sin(a + q) * r * (0.75 + rnd(i * 7 + q) * 0.4)); x.fill(); }
    x.font = `600 16px "${text}"`; x.fillStyle = INK; x.textAlign = "center";
    for (let v = lo; v <= hi; v++) x.fillText(v, clamp(Xg(v), 8, w - 8), h - 6);
    x.font = `700 16px "${text}"`; x.textBaseline = "middle";
    const yOf = (o) => (lanes.length - 1 - o.lane) * step + (slim ? 40 : 22);
    for (const o of list) { const y = yOf(o); x.strokeStyle = INK; x.lineWidth = 1.5; x.beginPath(); x.moveTo(o.x, y); x.lineTo(o.x, y0 + band); x.stroke(); }
    for (const o of list) { const y = yOf(o); x.fillStyle = "#fff"; if (slim) x.fillRect(o.tx - 2, y - o.r - 21, o.w + 4, 20); else x.fillRect(o.right ? o.x + o.r + 4 : o.x - o.r - 8 - o.w, y - 11, o.w + 6, 22); x.fillStyle = isDecaf(o.name) ? "#b06a3b" : INK; x.beginPath(); x.arc(o.x, y, o.r, 0, 7); x.fill(); x.fillStyle = INK; x.textAlign = slim || o.right ? "left" : "right"; if (slim) x.fillText(o.label, o.tx, y - o.r - 10, w - 4); else x.fillText(o.label, o.x + (o.right ? 1 : -1) * (o.r + 8), y, w * 0.7); }
  }

  // ---- caffeine ----
  const HR = 36e5, KE = Math.LN2 / 5, KA = 4, LIMIT = 50;
  const left = (mg, h) => (h <= 0 ? 0 : ((mg * KA) / (KA - KE)) * (Math.exp(-KE * h) - Math.exp(-KA * h)));
  const mgOf = (b) => (isWater(b.full) ? 0 : b.dose * (isDecaf(b.full) ? 0.3 : 10) * share);
  const inYou = (time, extra) => brews.reduce((a, b) => a + left(mgOf(b), (time - (b.end || Date.now())) / HR), 0) + (extra ? left(extra.mg, (time - extra.t) / HR) : 0);
  let span0 = 0, span1 = 1, plotL = 0, plotR = 1;
  function bedAt() { const n = Date.now(), l = k.local(n), mid = n - l.frac * HR; let b = mid + bed * HR; if (b < n - 0.5 * HR) b += k.DAY; return b; }
  function buzz() {
    const c = $(".buzz canvas"), w = c.clientWidth, h = w < 560 ? 270 : 330; if (!w) return;
    c.style.height = h + "px";
    const now = Date.now(), bt = bedAt(), mid = now - k.local(now).frac * HR, g = ghost == null ? now : Math.max(now, ghost), pot = 28 * 10 * share, extra = { t: g, mg: pot };
    span0 = mid - 0.75 * k.DAY; if (w < 560 || inYou(span0 + 12 * HR) + inYou(mid) + inYou(now) < 25) span0 = mid; span1 = Math.max(bt, mid + k.DAY) + (w < 560 ? 4 : 10) * HR; plotL = 0; plotR = w - 58;
    const x = k.canvas(c, w, h), top = 34, bot = h - 30, max = Math.max(120, pot * 1.12, ...Array.from({ length: 60 }, (_, i) => inYou(span0 + ((span1 - span0) * i) / 60, extra))) * 1.05;
    const Xt = (v) => plotL + ((v - span0) / (span1 - span0)) * (plotR - plotL), Yv = (v) => bot - (v / max) * (bot - top);
    x.font = `600 15px "${text}"`; x.textAlign = "left"; x.fillStyle = "#5a4a43"; x.strokeStyle = LINE; x.lineWidth = 1;
    for (let v = 0; v <= max; v += 100) { x.beginPath(); x.moveTo(plotL, Yv(v)); x.lineTo(plotR, Yv(v)); x.stroke(); x.fillText(`${v} mg`, plotR + 6, Yv(v) + 5); }
    x.fillStyle = "#dfe8f3"; x.fillRect(Xt(bt), top - 8, Math.min(plotR, Xt(bt + 8 * HR)) - Xt(bt), bot - top + 8);
    const curve = (f, a, b) => { x.beginPath(); for (let i = 0; i <= 240; i++) { const q = a + ((b - a) * i) / 240; x.lineTo(Xt(q), Yv(f(q))); } };
    curve((q) => inYou(q, extra), g, span1); x.lineTo(Xt(span1), bot); x.lineTo(Xt(g), bot); x.fillStyle = "rgba(201,122,53,.28)"; x.fill();
    curve((q) => inYou(q), span0, span1); x.lineTo(Xt(span1), bot); x.lineTo(Xt(span0), bot); x.fillStyle = "#4a1c0c"; x.fill();
    curve((q) => inYou(q, extra), g, span1); x.strokeStyle = "#b4571d"; x.lineWidth = 3; x.stroke();
    x.fillStyle = "#5a4a43"; x.textAlign = "center";
    for (let q = mid - k.DAY; q < span1; q += 6 * HR) { const X1 = Xt(q); if (X1 < 18 || X1 > plotR - 18) continue; const hr = Math.round((q - mid) / HR + 240) % 24; x.fillText(hr === 0 ? "Midnight" : hr === 12 ? "Noon" : `${hr % 12} ${hr < 12 ? "AM" : "PM"}`, X1, h - 8); }
    const pin = (q, label, col, y) => { x.strokeStyle = col; x.lineWidth = 2; x.beginPath(); x.moveTo(Xt(q), y); x.lineTo(Xt(q), bot); x.stroke(); x.fillStyle = col; const tw = x.measureText(label).width; x.textAlign = "left"; const px = Xt(q) + 7; x.fillText(label, px + tw > plotR || (w < 560 && col !== "#33517c" && px > tw + 14) ? px - tw - 14 : px, y + 11); };
    const at0 = inYou(bt, extra);
    pin(bt, `Bed, ${k.time(bt)}`, "#33517c", 6);
    x.fillStyle = "#b4571d"; x.beginPath(); x.arc(Xt(bt), Yv(at0), 7, 0, 7); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 2; x.stroke();
    if (Math.abs(g - bt) > 1e3) pin(g, g - now < 6e4 ? "Brew now" : `Brew at ${k.time(g)}`, "#96400f", 26);
    // Handle.
    x.fillStyle = "#96400f"; x.beginPath(); x.arc(Xt(g), bot, 11, 0, 7); x.fill(); x.strokeStyle = "#fff"; x.lineWidth = 3; x.stroke();
    // Last call: the latest full pot that leaves less than LIMIT at bedtime.
    let call = null; for (let q = bt - 0.5 * HR; q > bt - 24 * HR; q -= 3e5) if (inYou(bt, { t: q, mg: pot }) <= LIMIT) { call = q; break; }
    const still = inYou(now);
    $(".buzz h2").textContent = !call ? "No room for a pot before bed" : call > now ? `Last call today is ${k.time(call)}` : `Last call was ${k.time(call)}`;
    $(".why").textContent = `A 450 ml pot after that leaves more than ${LIMIT} mg in you at ${k.time(bt)}. ${still < 1 ? "Right now you carry almost nothing" : `Right now you carry about ${Math.round(still)} mg`} from recorded brews. Drag the dot: a brew ${g - now < 6e4 ? "now" : `at ${k.time(g)}`} leaves about ${Math.round(at0)} mg at bedtime. The same pot of decaf leaves ${Math.max(1, Math.round(inYou(bt, { t: g, mg: pot * 0.03 })))}.`;
    c.setAttribute("aria-valuetext", `${k.time(g)}, ${Math.round(at0)} mg at bedtime`);
    root.querySelectorAll("[data-share]").forEach((b) => b.setAttribute("aria-pressed", +b.dataset.share === share));
  }

  // ---- rings on the table ----
  async function table() {
    const r = (await k.stats([ID + "total_brews"], Date.now() - 400 * k.DAY, "hour", ["change"]))[ID + "total_brews"] || [];
    const first = brews.at(-1)?.t ?? Infinity;
    rings = r.filter((x) => x.change > 0 && x.change < 6 && x.start < first - HR).flatMap((x) => Array.from({ length: x.change }, (_, i) => ({ t: x.start + HR * (0.3 + 0.35 * i) }))).concat(brews.map((b) => ({ t: b.end || b.t, b }))).sort((a, b) => a.t - b.t);
    stain();
  }
  function stain() {
    const c = $(".marks canvas"), w = c.clientWidth, h = w < 560 ? 420 : 460; if (!w || !rings.length) return;
    c.style.height = h + "px";
    const x = k.canvas(c, w, h), left0 = 78, a = rings[0].t - k.DAY, b = Date.now() + k.DAY, R = clamp(w / 34, 13, 34), bot = h - 34;
    const Xt = (v) => left0 + R + ((v - a) / (b - a)) * (w - left0 - 2 * R), Yh = (f) => 8 + (((f + 20) % 24) / 24) * (bot - 8);
    x.font = `600 15px "${text}"`; x.fillStyle = "#5a4a43"; x.strokeStyle = LINE; x.textBaseline = "middle";
    for (const [f, n] of [[6, "6 AM"], [12, "Noon"], [18, "6 PM"], [0, "Midnight"]]) { x.beginPath(); x.moveTo(left0, Yh(f)); x.lineTo(w, Yh(f)); x.stroke(); x.fillText(n, 0, Yh(f)); }
    let mo = ""; x.textAlign = "left"; let lastX = -99;
    for (let q = a; q < b; q += k.DAY / 2) { const n = k.local(q).month; if (n !== mo) { mo = n; const px = q === a ? left0 : Xt(q); if (px - lastX > 34) { x.fillText(k.fmt(q, { month: "short" }), px, h - 12); lastX = px; } } }
    x.globalCompositeOperation = "multiply"; ringHits = [];
    rings.forEach((g, i) => {
      const px = Xt(g.t), py = clamp(Yh(k.local(g.t).frac), R, bot - R * 0.4), z = 0.85 + rnd(i + 3) * 0.3, o = rnd(i) * 6.3, col = g.b && isDecaf(g.b.full) ? "176,106,59" : "92,36,14";
      ringHits.push([px, py, g]);
      for (let q = 0; q < 72; q++) { const an = (q / 72) * Math.PI * 2, al = 0.2 + 0.62 * Math.max(0, 0.5 + 0.5 * Math.sin(an + o) + 0.3 * Math.sin(an * 3 + o * 2)), rr = R * z * (0.76 + 0.022 * Math.sin(an * 2 + o)); x.strokeStyle = `rgba(${col},${Math.min(1, al * 0.95)})`; x.lineWidth = R * (0.07 + 0.09 * rnd(i * 72 + q)); x.beginPath(); x.arc(px, py, rr, an, an + 0.1); x.stroke(); }
      x.fillStyle = `rgba(${col},.09)`; x.beginPath(); x.arc(px, py, R * z * 0.75, 0, 7); x.fill();
      if (g.b) { x.strokeStyle = `rgba(${col},.75)`; x.lineWidth = 1.5; x.beginPath(); x.arc(px, py, R * z * 0.62, 0, 7); x.stroke(); }
      for (let q = 0; q < 3; q++) if (rnd(i * 9 + q) > 0.55) { const an = rnd(i * 5 + q) * 6.3, d = R * (1 + rnd(i * 3 + q) * 0.4); x.fillStyle = `rgba(${col},.45)`; x.beginPath(); x.arc(px + Math.cos(an) * d, py + Math.sin(an) * d, 0.8 + rnd(i + q) * 1.8, 0, 7); x.fill(); }
    });
    x.globalCompositeOperation = "source-over";
    const hrs = Array(24).fill(0), dys = {}; rings.forEach((g) => { hrs[k.local(g.t).hour]++; const d = k.weekday(g.t); dys[d] = (dys[d] || 0) + 1; });
    const pk = hrs.indexOf(Math.max(...hrs)), order = Object.entries(dys).sort((p, q) => q[1] - p[1]), morning = hrs.slice(4, 12).reduce((p, q) => p + q, 0);
    $(".marks h2").textContent = `${rings.length} rings on the table`;
    $(".marks p").textContent = `One for each brew since ${k.fmt(rings[0].t, { month: "long", day: "numeric" })}. ${pk % 12 || 12} ${pk < 12 ? "AM" : "PM"} is your hour, ${order[0][0]} is your day, and ${Math.round((morning / rings.length) * 100)}% happen before noon. Select a double ring to replay that brew.`;
  }

  // ---- hands ----
  const inGlass = (e) => { const b = cv.getBoundingClientRect(), px = (e.clientX - b.left - cx) / s, py = (e.clientY - b.top - oy) / s; return Math.abs(px) < G.x && py > G.top && py < G.bot ? { x: ((px + G.x) / (2 * G.x)) * glass.nx, y: ((py - G.top) / (G.bot - G.top)) * glass.ny } : null; };
  let grab = null;
  k.on(cv, "pointermove", (e) => { const p = inGlass(e); cv.style.cursor = p ? "grab" : ""; if (p && grab) { const u = clamp((p.x - grab.x) * 0.5, -3, 3), v = clamp((p.y - grab.y) * 0.5, -3, 3); const f = () => ({ x: p.x, y: p.y, r: 26, u, v }); f.over = true; stir.push(f); wake(); } grab = p; });
  k.on(cv, "pointerleave", () => (grab = null));
  k.on($(".stir button"), "click", () => { const t0 = performance.now(), f = (now) => { const q = (now - t0) / 2200; if (q >= 1) { f.over = true; return null; } const a = q * 22, r = glass.nx * 0.3; return { x: glass.nx / 2 + Math.cos(a) * r, y: glass.ny * 0.68 + Math.sin(a) * glass.ny * 0.16, r: 60, u: -Math.sin(a) * 0.8, v: Math.cos(a) * 0.5 }; }; stir.push(f); wake(); });
  k.on(go, "click", () => { if (!m) return; if (!play && t >= m.dur - 0.1) jump(0); play = !play; go.textContent = play ? "Pause" : "Play"; wake(); });
  k.on(input, "input", () => { if (!m || live) return; play = false; go.textContent = "Play"; jump(+input.value); });
  k.on($(".picks"), "click", (e) => { const b = brews.find((q) => q.id === e.target.closest("button")?.dataset.b); if (b) watch(b); });
  const up = () => $(".hero").scrollIntoView({ behavior: k.calm ? "auto" : "smooth", block: "start" });
  k.on($(".rows"), "click", (e) => { const r = recipes.find((q) => q.id === e.target.closest(".row")?.dataset.r); if (r) { dry(r); up(); } });
  k.on(amt, "input", () => { shelf(); if (cur?.rid) dry(cur.r, false); });
  const aim = (e) => { const b = $(".buzz canvas").getBoundingClientRect(); ghost = Math.round((span0 + ((e.clientX - b.left) / (plotR - plotL)) * (span1 - span0)) / 9e5) * 9e5; if (ghost < Date.now()) ghost = null; else ghost = Math.min(ghost, bedAt()); buzz(); };
  let drag = false;
  k.on($(".buzz canvas"), "pointerdown", (e) => { drag = true; e.target.setPointerCapture?.(e.pointerId); aim(e); });
  k.on($(".buzz canvas"), "pointermove", (e) => drag && aim(e));
  k.on($(".buzz canvas"), "pointerup", () => (drag = false)); k.on($(".buzz canvas"), "pointercancel", () => (drag = false));
  k.on($(".buzz canvas"), "keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const q = Math.round((ghost ?? Date.now()) / 9e5) * 9e5 + d * 9e5; ghost = q < Date.now() ? null : Math.min(q, bedAt()); buzz(); });
  k.on($(".buzz"), "click", (e) => { const b = e.target.closest("[data-share]"); if (b) { share = +b.dataset.share; store("share", share); buzz(); } });
  $(".buzz select").value = bed; k.on($(".buzz select"), "change", (e) => { bed = +e.target.value; store("bed", bed); ghost = null; buzz(); });
  const ringAt = (e) => { const b = $(".marks canvas").getBoundingClientRect(), px = e.clientX - b.left, py = e.clientY - b.top; return ringHits.filter((q) => q[2].b && Math.hypot(q[0] - px, q[1] - py) < 34).sort((p, q) => Math.hypot(p[0] - px, p[1] - py) - Math.hypot(q[0] - px, q[1] - py))[0]?.[2].b; };
  k.on($(".marks canvas"), "click", (e) => { const b = ringAt(e); if (b) { watch(b); up(); } });
  k.on($(".marks canvas"), "pointermove", (e) => (e.target.style.cursor = ringAt(e) ? "pointer" : ""));

  function size() {
    const box = $(".view"); W = box.clientWidth; H = box.clientHeight; if (!W || !H) return;
    k.canvas(cv, W, H); s = Math.min(H / 640, W / 330); cx = W / 2; oy = (H - 640 * s) / 2; still(); wake();
    if (m) { draw(performance.now(), 0.016); dial(); }
  }
  k.resize($(".view"), size);
  let bw = 0; k.resize($(".body"), (w) => { if (w === bw) return; bw = w; ruler(); buzz(); stain(); });
  let loading = false;
  const fine = $(".make .fine").textContent;
  async function start() {
    if (loading) return;
    loading = true;
    try { await load(); } finally { loading = false; }
  }
  async function load() {
    try {
      const ids = (await fellow("list_profiles")).profiles;
      recipes = (await Promise.all(ids.map((p) => fellow("get_profile_details", { profile_id: p.id }).then((r) => r.profile, () => null)))).filter((r) => r?.ratio);
      $(".make .fine").textContent = fine;
    } catch (e) { $(".make .fine").textContent = `The brewer did not send its recipes: ${e.message}. Check the Fellow Aiden integration.`; }
    if (k.signal.aborted) return;
    brews = await records();
    if (k.signal.aborted) return;
    const q = brews[0]?.r?.lastGBQuantity || brews[0]?.ml; if (q) amt.value = q;
    shelf(); ruler(); buzz();
    if (brews.length) watch(brews[0]); else if (recipes.length) dry(recipes[0]); else $("h1").textContent = "No brews and no recipes yet";
    table().catch(() => {});
  }
  Promise.all([k.font(title), k.font(text)]).then(() => { dialKey = ""; if (m) dial(); ruler(); buzz(); stain(); });
  start().catch((e) => { $("h1").textContent = "The brewer did not answer"; $(".lead p").textContent = `${e.message}. Check the Fellow Aiden integration, then reload.`; });
  // New brews, and a brew in progress.
  let was = null, busy = false;
  async function follow() {
    if (busy || !brews) return;
    busy = true;
    try {
      const old = cur, list = await records(); brews = list;
      if (list[0]?.live) { const p = play; if (old?.live || old?.id !== list[0].id) { if (!old?.live) watch(list[0]); else { cur = list[0]; m = brew(cur.list, cur.ml, cur.dose); m.top = Math.max(1, m.out[m.n - 1]); input.max = m.dur; } } play = p && !live; }
      else if (old?.live) { live = false; go.hidden = false; if (list[0]) { watch(list[0], false); table().catch(() => {}); } }
      marks(); buzz();
    } finally { busy = false; }
  }
  k.every(5e3, () => live && follow().catch(() => {}));
  k.every(6e4, buzz);
  // Home Assistant can still be starting when the page opens. Ask again when the brewer is back.
  k.every(1e4, () => !recipes.length && k.st(ID + "total_brews") != null && start().catch(() => {}));
  return { update() { const now = `${k.st("binary_sensor.aiden_brewing")}|${k.st(ID + "total_brews")}`; if (was && now !== was) follow().catch(() => {}); was = now; } };
}
