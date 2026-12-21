// Two Legs: a US house gets two 120 V legs. The smart plugs give away which leg they are on,
// because plugs on one leg rise and fall together.
const CSS = `
:host{background:#f5b81c;color:#17130a;font:500 17px/1.45 "Atlas Familjen",system-ui,sans-serif}
*{box-sizing:border-box}
.page{max-width:1560px;margin:auto;padding:clamp(16px,2.4vw,36px) clamp(16px,2.8vw,44px) 64px}
h1,h2,.v,.num{font-family:"Atlas Shoulders","Arial Narrow",sans-serif}
.top{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:12px clamp(28px,5vw,80px);align-items:end}
h1{font-weight:900;font-size:clamp(64px,10.5vw,168px);line-height:.8;margin:0;letter-spacing:-.015em}
.leg .v{font-weight:800;font-size:clamp(52px,6vw,92px);line-height:.85;font-variant-numeric:tabular-nums}
.leg{border-left:14px solid var(--c);padding-left:16px;min-width:200px}
.leg b{font-size:18px}
p{margin:0;max-width:64ch}
.say{font-size:clamp(18px,1.5vw,22px);line-height:1.35;margin:26px 0 18px;max-width:70ch}
.bar{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 24px;align-items:center;margin-top:8px}
button{font:inherit;color:inherit;border:0;background:none;cursor:pointer;text-align:left}
.seg button{font-weight:700;padding:8px 16px;min-height:44px;border:2px solid #17130a;margin-left:-2px}
.seg button[aria-pressed=true]{background:#17130a;color:#f5b81c}
button:focus-visible{outline:4px solid #fff;outline-offset:0}
.plot{position:relative;margin-top:10px}
.plot canvas{display:block;width:100%;height:clamp(280px,42vh,430px);cursor:crosshair}
.tip{position:absolute;top:0;pointer-events:none;background:#17130a;color:#fff;padding:8px 12px;font-weight:600;font-size:15px;line-height:1.35;transform:translateX(-50%);white-space:nowrap}
.tip[hidden]{display:none}
h2{font-weight:900;font-size:clamp(34px,3.6vw,54px);line-height:.92;margin:0 0 12px}
.two{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(28px,4vw,64px);margin-top:54px;align-items:start}
.panel{background:#5d6367;color:#fff;padding:20px;border-radius:10px;border:5px solid #43484b}
.panel .cols{display:grid;grid-template-columns:1fr 1fr;gap:0 34px;position:relative}
.panel .cols::before{content:"";position:absolute;left:calc(50% - 5px);top:0;bottom:0;width:10px;background:#c98a4b}
.panel h3{margin:0 0 10px;font-size:17px;font-weight:700}
.brk{display:grid;grid-template-columns:1fr 40px;gap:12px;align-items:center;width:100%;background:#1d1f21;padding:12px 12px;margin-bottom:8px;border-radius:4px;min-height:68px;line-height:1.2}
.cols>div:last-child .brk{grid-template-columns:40px 1fr;text-align:right}
.cols>div:last-child .brk i{order:-1}
.brk b{display:block;font-weight:700}
.brk span{font-size:15px;color:#d6d9da}
.brk em{display:block;font-style:normal;font-weight:700;color:#ffcf4d;margin-top:3px}
.brk i{height:38px;border-radius:3px;background:linear-gradient(#3a3d40 0 50%,var(--c) 50% 100%);border:2px solid #000}
.brk.off i{background:linear-gradient(#8b9094 0 50%,#3a3d40 50% 100%)}
.ev{list-style:none;margin:0;padding:0}
.ev li{display:grid;grid-template-columns:104px 1fr;gap:16px;padding:13px 0;border-top:3px solid #17130a;line-height:1.35}
.ev time{font-weight:700;font-variant-numeric:tabular-nums}
.ev b{display:block;font-weight:700}
.grid{display:grid;gap:3px;margin-top:16px;max-width:620px}
.grid span{aspect-ratio:1.5;display:grid;place-items:center;font-weight:700;font-size:15px;font-variant-numeric:tabular-nums;min-width:0}
.grid .h{aspect-ratio:auto;font-size:14px;line-height:1.1;align-self:end;justify-self:start;padding:2px;overflow-wrap:anywhere}
.grid .r{justify-self:end;align-self:center;text-align:right}
.day{display:block;width:100%;height:250px}
@media(max-width:560px){.grid .h:not(.r){writing-mode:vertical-rl;transform:rotate(180deg);justify-self:center;overflow-wrap:normal;white-space:nowrap}}
@media(max-width:860px){.top{grid-template-columns:1fr 1fr}h1{grid-column:1/-1}.leg{min-width:0;border-left-width:9px;padding-left:10px}.two{grid-template-columns:minmax(0,1fr)}.panel{padding:12px}.panel .cols{gap:0 22px}.brk,.cols>div:last-child .brk{grid-template-columns:1fr}.brk i{display:none}.cols>div:last-child .brk{text-align:left}.ev li{grid-template-columns:84px 1fr}.grid span{font-size:12px}.grid .h{font-size:11px}}
`;
const LEG = [["Black leg", "#17130a"], ["Red leg", "#c81e12"]];
export function mount(root, k) {
  const { esc } = k;
  k.font("Atlas Shoulders"); k.font("Atlas Familjen");
  const plugs = Object.keys(k.h.states).filter((id) => /_volts$/.test(id) && k.attr(id, "device_class") === "voltage" && k.num(id) != null).sort();
  const room = (id) => { const a = k.area(id); return (a && k.h.areas?.[a]?.name) || (k.attr(id, "friendly_name") || id).replace(/ volts$/i, ""); };
  root.innerHTML = `<style>${CSS}</style><div class="page"><div class="top"><h1>Two Legs</h1>${LEG.map(([n, c]) => `<div class="leg" style="--c:${c}"><b>${n}</b><div class="v">—</div></div>`).join("")}</div>
<p class="say">Comparing the plugs.</p><div class="bar"><b class="cap"></b><div class="seg" role="group" aria-label="Period">${[1, 6, 24].map((h) => `<button data-h="${h}" aria-pressed="${h === 6}">${h === 1 ? "1 hour" : h + " hours"}</button>`).join("")}</div></div><div class="plot"><canvas></canvas><div class="tip" hidden></div></div>
<div class="two"><div><h2>What switched on and off</h2><ul class="ev"></ul></div><div><h2>Which plug is where</h2><div class="panel"><div class="cols"><div></div><div></div></div></div></div></div>
<div class="two"><div><h2>How the house gave it away</h2><p>Each square compares two plugs. The number is how closely their voltages move together, from 0 to 1, over three days. Plugs that match share a leg.</p><div class="grid"></div></div><div><h2>The street’s daily rhythm</h2><p class="rh"></p><canvas class="day"></canvas></div></div></div>`;
  const $ = (s) => root.querySelector(s), cv = $(".plot canvas"), tip = $(".tip");
  let legs = null, off = {}, corr = [], hours = 6, series = [[], []], events = [], W = 0, H = 0, t0 = 0, t1 = 0, dom = [114, 126], evDone = false;
  const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : null; };
  const cor = (a, b) => {
    const n = a.length, ma = a.reduce((x, y) => x + y, 0) / n, mb = b.reduce((x, y) => x + y, 0) / n;
    let u = 0, v = 0, w = 0;
    for (let i = 0; i < n; i++) { u += (a[i] - ma) * (b[i] - mb); v += (a[i] - ma) ** 2; w += (b[i] - mb) ** 2; }
    return v && w ? u / Math.sqrt(v * w) : 0;
  };
  async function sort() {
    const r = await k.stats(plugs, Date.now() - 3 * k.DAY, "5minute"), use = plugs.filter((p) => r[p]?.length > 200);
    if (use.length < 2) throw new Error("two plugs with a day of history are needed");
    const maps = use.map((p) => new Map(r[p].map((q) => [q.start, q.mean]))), ts = [...maps[0].keys()].filter((t) => maps.every((m) => m.get(t) != null)).sort();
    // Compare changes, not levels: each plug's calibration differs, and slow drift is shared.
    const d = maps.map((m) => ts.slice(1).map((t, i) => m.get(t) - m.get(ts[i])));
    corr = use.map((_, i) => use.map((_, j) => (i === j ? 1 : cor(d[i], d[j]))));
    const a = [], b = [];
    use.forEach((p, i) => (corr[0][i] > 0.5 ? a : b).push(p));
    legs = (a.length >= b.length ? [a, b] : [b, a]);
    use.forEach((p, i) => (off[p] = med([...maps[i].values()])));
    // Each leg is read by its best-connected plug, set to that leg's middle calibration.
    legs.lead = legs.map((g) => [...g].sort((p, q) => g.reduce((s, z) => s + corr[use.indexOf(q)][use.indexOf(z)] - corr[use.indexOf(p)][use.indexOf(z)], 0))[0]);
    legs.mid = legs.map((g) => med(g.map((p) => off[p])));
    legs.use = use;
  }
  const norm = (leg, v) => v - off[legs.lead[leg]] + legs.mid[leg];
  let raw = [[], []], histStart = 0;
  async function pull() {
    const now = Date.now(), ids = legs.lead.filter(Boolean);
    const from = histStart ? raw[0].at(-1)?.[0] ?? now - k.DAY : now - k.DAY;
    const r = await k.history(ids, from, now);
    legs.lead.forEach((id, i) => {
      if (!id) return;
      const add = (r[id] || []).map((p) => [(p.lu ?? p.lc) * 1000, +p.s]).filter((p) => p[1] > 60 && p[0] > (raw[i].at(-1)?.[0] ?? 0)).map((p) => [p[0], norm(i, p[1])]);
      raw[i] = raw[i].concat(add).filter((p) => p[0] > now - k.DAY);
    });
    histStart = now; evDone = false;
  }
  // Values on an even 20 s grid.
  const grid = (a, from, to) => { const o = []; let j = 0; for (let t = from; t < to; t += 2e4) { while (j < a.length - 1 && a[j + 1][0] <= t) j++; o.push(a[j]?.[1] ?? null); } return o; };
  function detect() {
    const to = Date.now(), from = to - k.DAY, [A, B] = raw.map((a) => grid(a, from, to)), st = [];
    if (!raw[1].length) return [];
    const step = (X, i) => med(X.slice(i, i + 3)) - med(X.slice(i - 3, i));
    for (let i = 3; i < A.length - 3; i++) {
      if (from + i * 2e4 < Math.max(raw[0][0][0], raw[1][0][0]) + 9e4) continue;
      const a = step(A, i), b = step(B, i);
      if (Math.max(Math.abs(a), Math.abs(b)) < 0.75) continue;
      let bi = i; // the steepest point near here
      for (let j = i + 1; j < Math.min(A.length - 3, i + 3); j++) if (Math.abs(step(A, j)) + Math.abs(step(B, j)) > Math.abs(step(A, bi)) + Math.abs(step(B, bi))) bi = j;
      const x = step(A, bi), y = step(B, bi), lo = Math.min(Math.abs(x), Math.abs(y)), hi = Math.max(Math.abs(x), Math.abs(y));
      st.push({ t: from + bi * 2e4, a: x, b: y, kind: Math.sign(x) === Math.sign(y) && lo / hi > 0.4 ? 2 : Math.abs(x) > Math.abs(y) ? 0 : 1 });
      i = bi + 2;
    }
    // Quick repeats of one kind are one appliance cycling.
    const out = [];
    for (const s of st) {
      const g = out.findLast((q) => q.kind === s.kind && s.t - q.end < 3.2e5);
      if (g) { g.end = s.t; g.n++; g.steps.push(s); } else out.push({ kind: s.kind, t: s.t, end: s.t, n: 1, steps: [s] });
    }
    return out;
  }
  function story() {
    const now = Date.now();
    events = detect();
    const big = events.map((e) => ({ ...e, size: Math.max(...e.steps.map((s) => Math.max(Math.abs(s.a), Math.abs(s.b)))) }));
    const top = (a, n) => a.sort((p, q) => q.n * q.size - p.n * p.size).slice(0, n);
    const rows = [...top(big.filter((e) => e.n >= 4), 4), ...top(big.filter((e) => e.n < 4 && e.size > 1.1), 4)].sort((a, b) => b.t - a.t);
    const told = {};
    const drop = (e) => { const s = e.steps[0]; return (e.kind === 1 ? s.b : e.kind === 0 ? s.a : (s.a + s.b) / 2) < 0; };
    $(".ev").innerHTML = rows.map((e) => {
      const mins = Math.round((e.end - e.t) / 6e4), v = e.size.toFixed(1), leg = LEG[e.kind]?.[0].toLowerCase();
      const text = e.n >= 4
        ? e.kind === 2 ? [`Something big cycled for ${mins} minutes`, `Both legs moved together ${e.n} times, about every ${Math.round((e.end - e.t) / 1000 / (e.n - 1))} seconds.${told.big++ ? "" : ((told.big = 1), " That is how a 240 V appliance behaves: an oven, a dryer or a heat pump. A neighbour on the same transformer can look the same.")}`]
          : [`Something on the ${leg} cycled for ${mins} minutes`, `${e.n} steps of up to ${v} V on one leg only, so it runs on 120 V.`]
        : e.kind === 2 ? [`Both legs ${drop(e) ? "fell" : "rose"} by about ${v} V`, drop(e) ? "A 240 V load started, or the street did it." : "A 240 V load stopped, or the street did it."]
          : [`The ${leg} ${drop(e) ? "fell" : "rose"} by ${v} V alone`, drop(e) ? "A strong 120 V load started: a kettle, a heater or a vacuum." : "A strong 120 V load stopped."];
      const day = k.local(e.t).key === k.local(now).key ? "" : "Yesterday ";
      return `<li><time>${day}${k.time(e.t)}</time><div><b>${text[0]}</b>${text[1]}</div></li>`;
    }).join("") || "<li><time>24 hours</time><div><b>A quiet day</b>No load was strong enough to move the voltage.</div></li>";
  }
  function layout() {
    if (!legs || !raw[0].length) return;
    W = cv.clientWidth; H = cv.clientHeight;
    t1 = Date.now(); t0 = t1 - hours * 36e5;
    const bucket = Math.max(1, (t1 - t0) / (W / 1.5));
    series = raw.map((a) => {
      const o = [];
      for (const [t, v] of a) { if (t < t0) continue; const q = Math.floor((t - t0) / bucket), l = o.at(-1); l?.q === q ? ((l.lo = Math.min(l.lo, v)), (l.hi = Math.max(l.hi, v)), (l.s += v), l.n++) : o.push({ q, t: t0 + (q + 0.5) * bucket, lo: v, hi: v, s: v, n: 1 }); }
      return o;
    });
    const all = series.flat();
    dom = [Math.min(...all.map((p) => p.lo)) - 0.6, Math.max(...all.map((p) => p.hi)) + 0.6];
    draw();
  }
  const X = (t) => ((t - t0) / (t1 - t0)) * (W - 50), Y = (v) => H - 32 - ((v - dom[0]) / (dom[1] - dom[0])) * (H - 44);
  function draw(at = null) {
    if (!W) return;
    const x = k.canvas(cv, W, H);
    x.font = '600 15px "Atlas Familjen"'; x.fillStyle = "#17130a";
    for (let v = Math.ceil(dom[0]); v <= dom[1]; v++) {
      if ((dom[1] - dom[0] > 9) && v % 2) continue;
      x.globalAlpha = v === 120 ? 0.7 : 0.2; x.fillRect(0, Y(v), W - 50, v === 120 ? 2 : 1); x.globalAlpha = 1;
      x.textAlign = "right"; x.fillText(`${v} V`, W, Y(v) + 5);
    }
    // Cycling appliances, shaded.
    for (const e of events) if (e.n >= 4 && e.end > t0) { x.fillStyle = "#ffffff70"; x.fillRect(X(Math.max(t0, e.t)), 8, Math.max(3, X(e.end) - X(Math.max(t0, e.t))), H - 40); }
    const stepH = hours === 1 ? 10 : hours === 6 ? 60 : W < 600 ? 360 : 180;
    x.fillStyle = "#17130a"; x.textAlign = "center";
    for (let t = Math.ceil(t0 / 6e5) * 6e5; t < t1; t += 6e5) { const l = k.local(t), m = Math.round(l.frac * 60); if (m % stepH || X(t) < 26 || X(t) > W - 80) continue; x.fillText(hours === 1 ? k.time(t) : k.fmt(t, { hour: "numeric" }), X(t), H - 8); }
    series.forEach((s, i) => {
      x.fillStyle = x.strokeStyle = LEG[i][1];
      x.globalAlpha = 0.24; x.beginPath(); s.forEach((p) => x.lineTo(X(p.t), Y(p.hi))); [...s].reverse().forEach((p) => x.lineTo(X(p.t), Y(p.lo))); x.fill();
      x.globalAlpha = 1; x.lineWidth = 2.4; x.lineJoin = "round"; x.beginPath(); s.forEach((p) => x.lineTo(X(p.t), Y(p.s / p.n))); x.stroke();
    });
    if (at != null) { x.fillStyle = "#17130a"; x.fillRect(X(at) - 1, 0, 2, H - 32); }
  }
  k.on(cv, "pointermove", (e) => {
    if (!series[0].length) return;
    const b = cv.getBoundingClientRect(), t = t0 + ((e.clientX - b.left) / (W - 50)) * (t1 - t0);
    if (t > t1) return void ((tip.hidden = true), draw());
    const v = series.map((s) => s.reduce((a, p) => (Math.abs(p.t - t) < Math.abs((a?.t ?? 0) - t) ? p : a), null));
    tip.hidden = false; tip.innerHTML = `${k.time(t)}<br>${v.map((p, i) => (p ? `${LEG[i][0]} ${(p.s / p.n).toFixed(1)} V` : "")).filter(Boolean).join("<br>")}`;
    tip.style.left = Math.max(80, Math.min(W - 80, e.clientX - b.left)) + "px"; draw(t);
  });
  k.on(cv, "pointerleave", () => { tip.hidden = true; draw(); });
  function board() {
    if (!legs) return;
    const show = legs.map((g, i) => med(g.map((p) => k.num(p) == null ? null : k.num(p) - off[p] + legs.mid[i]).filter((v) => v != null)));
    root.querySelectorAll(".leg .v").forEach((el, i) => (el.textContent = show[i] == null ? "—" : show[i].toFixed(1)));
    root.querySelectorAll(".cols>div").forEach((c, i) => {
      const html = `<h3>${LEG[i][0]}</h3>` + (legs[i] || []).map((p) => {
        // Lower than its usual place on the leg: a load on this plug's own circuit.
        const sag = k.num(p) == null || show[i] == null ? 0 : show[i] - (k.num(p) - off[p] + legs.mid[i]);
        const w = k.num(p.replace(/_volts$/, "_watts")), relay = p.replace("sensor.", "switch.").replace(/_volts$/, "_relay"), on = k.st(relay) === "on";
        return `<button class="brk ${on ? "" : "off"}" style="--c:${i ? "#e2483a" : "#f5b81c"}" data-id="${esc(p)}"><span><b>${esc(room(p))}</b>${k.num(p)?.toFixed(1) ?? "—"} V, ${on ? `${(w ?? 0).toFixed(0)} W` : "off"}${sag > 1.1 ? `<em>Sagging ${sag.toFixed(1)} V. Something strong runs on this circuit${(w ?? 0) < 200 ? ", but not through this plug" : ""}.</em>` : ""}</span><i></i></button>`;
      }).join("");
      if (c.dataset.h !== html) { c.dataset.h = html; c.innerHTML = html; }
    });
  }
  function evidence() {
    const order = legs.flat(), ix = order.map((p) => legs.use.indexOf(p));
    const g = $(".grid"); g.style.gridTemplateColumns = `minmax(58px,1.5fr) repeat(${order.length},minmax(0,1fr))`;
    g.innerHTML = `<span></span>${order.map((p) => `<span class="h">${esc(room(p))}</span>`).join("")}` + order.map((p, i) => `<span class="h r">${esc(room(p))}</span>` + order.map((_, j) => { const c = Math.max(0, corr[ix[i]][ix[j]]); return `<span style="background:rgba(23,19,10,${(0.04 + c * 0.96).toFixed(2)});color:${c > 0.45 ? "#f5b81c" : "#17130a"}">${i === j ? "" : c.toFixed(2)}</span>`; }).join("")).join("");
  }
  async function rhythm() {
    const c = $(".day"), id = legs.lead[0], r = (await k.stats([id], Date.now() - 14 * k.DAY, "hour"))[id] || [], b = Array.from({ length: 24 }, () => []);
    r.forEach((p) => b[k.local(p.start).hour].push(p.mean - off[id] + legs.mid[0]));
    const v = b.map((a) => (a.length ? a.reduce((x, y) => x + y) / a.length : null));
    if (v.some((q) => q == null)) { $(".rh").textContent = "One full day of history is needed."; return; }
    const hi = v.indexOf(Math.max(...v)), lo = v.indexOf(Math.min(...v)), h12 = (h) => `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`, n = Math.round(r.length / 24);
    $(".rh").textContent = `Average black leg voltage by hour, over ${n} days. It is lowest around ${h12(lo)}, when homes draw the most, and highest around ${h12(hi)}.`;
    const paint = () => {
      const w = c.clientWidth, h = 250; if (!w) return;
      const x = k.canvas(c, w, h), mn = Math.min(...v) - 0.3, mx = Math.max(...v) + 0.1, bw = (w - 4) / 24;
      x.font = '600 15px "Atlas Familjen"'; x.textAlign = "center";
      v.forEach((q, i) => {
        const y = 28 + (1 - (q - mn) / (mx - mn)) * (h - 62);
        x.fillStyle = "#17130a"; x.globalAlpha = 0.25; x.fillRect(i * bw + bw / 2, y, 1.5, h - 28 - y); x.globalAlpha = 1;
        x.beginPath(); x.arc(i * bw + bw / 2, y, i === hi || i === lo ? 8 : 5, 0, 7); x.fill();
        if (i === hi || i === lo) x.fillText(`${q.toFixed(1)} V`, Math.max(30, Math.min(w - 30, i * bw + bw / 2)), y - 13);
        if (i % (w < 500 ? 6 : 3) === 0) x.fillText(h12(i), Math.max(20, i * bw + bw / 2), h - 6);
      });
    };
    k.resize(c, paint); paint();
  }
  function lead() {
    const [a, b] = legs, names = (g) => { const n = g.map(room); return n.length < 2 ? n.join("") : n.slice(0, -1).join(", ") + " and " + n.at(-1); };
    $(".say").textContent = b.length ? `Power reaches the house on two separate 120 V legs. Nobody told Home Assistant which outlet is on which, but their voltages give it away. The plugs in ${names(a)} rise and fall together. ${names(b)} ${b.length > 1 ? "follow" : "follows"} the other leg.` : "All the plugs move together, so they share one leg. Move one to another room to find the second leg.";
    $(".cap").textContent = "Voltage on each leg. Pale bands are appliances that cycle.";
  }
  (async () => {
    try { await sort(); await pull(); }
    catch (e) { $(".say").textContent = `The legs cannot be sorted yet: ${e.message}.`; return; }
    if (k.signal.aborted) return;
    lead(); story(); layout(); board(); evidence(); rhythm().catch(() => {});
    k.every(3e4, () => pull().then(() => { story(); if (tip.hidden) layout(); }).catch(() => {}));
  })();
  k.on(root, "click", (e) => {
    const b = e.target.closest("button"); if (!b) return;
    if (b.dataset.h && b.closest(".seg")) { hours = +b.dataset.h; root.querySelectorAll(".seg button").forEach((q) => q.setAttribute("aria-pressed", +q.dataset.h === hours)); layout(); }
    if (b.dataset.id) k.info(b.dataset.id);
  });
  let lw = 0; k.resize($(".plot"), (w) => { if (w !== lw) { lw = w; layout(); } });
  k.font("Atlas Familjen").then(() => layout());
  return { update: board };
}
