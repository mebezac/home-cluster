// Temperature Blanket: one row a day, one stitch an hour, one square a month.
const YARN = [
  [35, "#1d2c63"], [40, "#28478c"], [45, "#3a6cae"], [50, "#6596c6"], [55, "#96b9d4"], [60, "#c3d2d8"],
  [65, "#efe4cb"], [70, "#f0c472"], [75, "#e89342"], [80, "#d5602f"], [85, "#ae3326"], [999, "#75191f"],
];
const yarn = (v) => YARN.find((y) => v < y[0])[1];
const shade = (hex, f) => "#" + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.substr(i, 2), 16) * f))).toString(16).padStart(2, "0")).join("");
const CSS = `
:host{background:#d3dfe4;color:#1a2836;font:400 17px/1.5 "Atlas Familjen",system-ui,sans-serif}
*{box-sizing:border-box}
.page{max-width:1480px;margin:auto;padding:clamp(20px,3vw,44px) clamp(16px,3vw,48px) 72px}
h1,h2{font-family:"Atlas Young",Georgia,serif;font-weight:400;line-height:1.04;letter-spacing:-.015em;margin:0;text-wrap:balance}
h1{font-size:clamp(36px,5vw,68px);max-width:17ch}
h2{font-size:clamp(28px,3vw,42px)}
p{margin:12px 0 0;max-width:62ch}
.line{width:100%;overflow-x:auto;scrollbar-width:thin;margin:6px 0 0}
.line svg{display:block;width:100%;min-width:760px;height:auto}
.line g[data-id]{cursor:pointer;outline:none}
.line g[data-id]:focus-visible path.body{stroke:#ae3326;stroke-width:5}
.rm{font:600 16px "Atlas Familjen";fill:#1a2836}
.dg{font:400 27px "Atlas Young";fill:#1a2836}
.ch{font:400 14px "Atlas Familjen";fill:#40536a}
section{margin-top:clamp(44px,5vw,76px)}
.pick{display:flex;flex-wrap:wrap;gap:8px;margin:20px 0 6px}
button{font:inherit;color:inherit;border:0;cursor:pointer;background:#fff8;padding:9px 16px;border-radius:4px 14px 4px 14px;min-height:44px;font-weight:600}
button[aria-pressed=true]{background:#1a2836;color:#fff}
button:focus-visible{outline:3px solid #ae3326;outline-offset:2px}
.scale{display:flex;flex-wrap:wrap;gap:4px 0;margin:18px 0 22px;font-size:14px;font-weight:600}
.scale span{flex:1 1 52px;max-width:104px}
.scale i{display:block;height:22px;background:repeating-linear-gradient(112deg,#0000 0 3px,#0002 3px 4px),var(--c);margin-bottom:3px}
.scale span:first-child i{border-radius:12px 0 0 12px}.scale span:last-child i{border-radius:0 12px 12px 0}
.quilt{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(196px,46%),1fr));gap:18px 14px}
.sq{padding:0;background:none;text-align:left;border-radius:0;min-height:0;font-weight:600;position:relative}
.sq canvas{display:block;width:100%;background:#e8eded;outline:3px solid #f7f4ea;outline-offset:-1px}
.sq b{display:block;margin-top:7px;font-weight:600;font-size:16px}
.sq b small{font-weight:400;font-size:14px;color:#40536a}
.tip{position:fixed;z-index:9;pointer-events:none;background:#1a2836;color:#fff;padding:7px 12px;font-weight:600;font-size:15px;transform:translate(-50%,calc(-100% - 14px));white-space:nowrap}
.tip[hidden]{display:none}
.fire{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(280px,1fr);gap:clamp(24px,4vw,64px);align-items:start}
.fire svg{display:block;width:100%;height:auto;overflow:visible}
.fire text{font:600 15px "Atlas Familjen";fill:#1a2836}
.fire text.q{font-weight:400;fill:#40536a;font-size:14px}
@media(max-width:560px){.match{overflow-x:auto;scrollbar-width:thin}.match svg{min-width:640px}}
@media(max-width:860px){.fire{grid-template-columns:minmax(0,1fr)}.quilt{gap:16px 12px}}
`;
export function mount(root, k) {
  const { esc } = k;
  k.font("Atlas Young"); k.font("Atlas Familjen");
  const title = (s) => s.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase());
  const src = Object.keys(k.h.states).filter((id) => id.startsWith("sensor.") && k.attr(id, "device_class") === "temperature" && !/^sensor\.(a1_|plug_|bt_tc_0\d_(bt|temp)|awtrix)|nozzle|bed_temp|exhaust|temperature_\d$|dewpoint/.test(id)).map((id) => {
    const a = k.area(id);
    const name = /thermostat/.test(id) ? "Thermostat" : /indoor_air/.test(id) ? "Air monitor" : a ? title(k.h.areas?.[a]?.name || a) : /^sensor\.living_room/.test(id) ? "Living Room" : null;
    return { id, name, outside: /yard|garage|porch/.test(a || ""), at: a || name === "Living Room" ? `in the ${name}` : `by the ${name?.toLowerCase()}` };
  }).filter((s) => s.name);
  for (const s of src) if (k.num(s.id) == null && src.some((q) => q !== s && q.name === s.name)) s.name += ", old sensor";
  const live = src.filter((s) => k.num(s.id) != null);
  let cur = null, months = {}, cells = new Map(), before = {};
  root.innerHTML = `<style>${CSS}</style><div class="page"><h1></h1><p class="lead"></p><div class="line"></div>
<section><h2>The blanket</h2><p>Each row is a day. Each stitch is an hour, from midnight on the left. Choose whose yarn to knit.</p><div class="pick"></div><div class="scale">${YARN.map(([t, c], i) => `<span><i style="--c:${c}"></i>${i === 0 ? "Under 35°" : i === YARN.length - 1 ? "85° up" : `${YARN[i - 1][0]}°`}</span>`).join("")}</div><div class="quilt" aria-live="polite"></div><p class="rec"></p></section>
<section><h2 class="burnt"></h2><p>One match for each day. The black part is the time the furnace burned out of 24 hours.</p><div class="fire" style="margin-top:22px"><div class="match"></div><div class="cost"></div></div></section><div class="tip" hidden></div></div>`;
  const $ = (s) => root.querySelector(s), tip = $(".tip");

  // ---- sweaters on the line, coldest first ----
  let lineKey = "";
  function sweaters() {
    const rows = live.map((s) => ({ ...s, v: k.num(s.id) })).filter((s) => s.v != null).sort((a, b) => a.v - b.v);
    if (!rows.length) return;
    const key = rows.map((r) => r.id + r.v.toFixed(1)).join() + Object.keys(before).length;
    if (key === lineKey) return;
    lineKey = key;
    const inside = rows.filter((r) => !r.outside), cold = inside[0], warm = inside.at(-1);
    $("h1").textContent = `The ${cold.name} needs a sweater`;
    $(".lead").textContent = `It is ${cold.v.toFixed(0)}° there and ${warm.v.toFixed(0)}° ${warm.at}. That is ${(warm.v - cold.v).toFixed(0)} degrees apart under one roof.`;
    const n = rows.length, w = 1380, step = w / n, y = (i) => { const t = (i + 0.5) / n; return 34 + 4 * 46 * t * (1 - t); };
    $(".line").innerHTML = `<svg viewBox="0 0 ${w} 330" role="group" aria-label="Rooms from coldest to warmest"><path d="M-10 34Q${w / 2} 126 ${w + 10} 34" fill="none" stroke="#1a2836" stroke-width="2.5"/>${rows.map((r, i) => {
      const x = (i + 0.5) * step, c = yarn(r.v), d = shade(c, 0.86), b = before[r.id], diff = b == null ? null : r.v - b;
      const knit = Array.from({ length: 8 }, (_, q) => `<path d="M-37 ${44 + q * 10}${Array.from({ length: 10 }, () => "l3.7 5 3.7-5").join("")}" fill="none" stroke="${d}" stroke-width="2.4"/>`).join("");
      return `<g data-id="${r.id}" role="button" tabindex="0" aria-label="${esc(r.name)} ${r.v.toFixed(0)} degrees" transform="translate(${x} ${y(i)}) rotate(${((i / (n - 1 || 1)) - 0.5) * -9})">
<path class="body" d="M-22 0Q0 16 22 0L42 10 72 84 50 96 38 62V134H-38V62L-50 96-72 84-42 10Z" fill="${c}" stroke="${shade(c, 0.7)}" stroke-width="2" stroke-linejoin="round"/>${knit}
<path d="M-22 0Q0 16 22 0" fill="none" stroke="${d}" stroke-width="7"/><path d="M-38 129H38M-69 78l20 10M69 78l-20 10" stroke="${d}" stroke-width="9"/>
<path d="M-30 -9v18M30 -9v18" stroke="#b98a55" stroke-width="6" stroke-linecap="round"/></g>
<text class="rm" x="${x}" y="${y(i) + 162}" text-anchor="middle">${esc(r.name)}</text><text class="dg" x="${x}" y="${y(i) + 192}" text-anchor="middle">${r.v.toFixed(1)}°</text>${diff == null ? "" : `<text class="ch" x="${x}" y="${y(i) + 213}" text-anchor="middle">${Math.abs(diff) < 0.5 ? "Same as yesterday" : `${Math.abs(diff).toFixed(0)}° ${diff > 0 ? "warmer" : "colder"} than yesterday`}</text>`}`;
    }).join("")}</svg>`;
  }

  // ---- knitting ----
  const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  function knit(c, m) {
    const w = c.clientWidth, days = m.days, sw = w / 24, sh = sw * 0.84, h = days * sh + 2;
    c.style.height = h + "px";
    c.style.marginBottom = (31 - days) * sh + "px";
    const x = k.canvas(c, w, h);
    for (let d = 0; d < days; d++) for (let q = 0; q < 24; q++) {
      const v = m.cells[d * 24 + q], X = q * sw, Y = d * sh;
      if (v == null) { x.fillStyle = "#c4d0d4"; x.fillRect(X + sw / 2 - 0.6, Y + sh / 2 - 0.6, 1.2, 1.2); continue; }
      const f = shade(yarn(v), 0.95 + hash(d, q) * 0.1);
      x.fillStyle = shade(yarn(v), 0.74); x.fillRect(X, Y, sw + 0.4, sh + 0.4);
      x.fillStyle = f;
      for (const s of [0, 1]) {
        // One leg of the V, mirrored for the other.
        const a = X + (s ? sw : 0), g = s ? -1 : 1, mid = X + sw / 2;
        x.beginPath();
        x.moveTo(a + g * 0.3, Y - sh * 0.1);
        x.quadraticCurveTo(a + g * sw * 0.36, Y + sh * 0.12, mid - g * 0.25, Y + sh * 0.72);
        x.quadraticCurveTo(mid - g * 0.1, Y + sh * 1.12, mid - g * sw * 0.12, Y + sh * 1.14);
        x.quadraticCurveTo(a + g * sw * 0.06, Y + sh * 0.7, a + g * 0.3, Y - sh * 0.1);
        x.fill();
      }
    }
  }
  const MN = (m) => k.fmt(new Date(m + "-15T12:00:00Z"), { month: "long", year: "numeric" });
  async function choose(s) {
    cur = s;
    $(".pick").querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b.dataset.id === s.id));
    if (!cells.has(s.id)) {
      $(".quilt").innerHTML = "<p>Winding the yarn</p>";
      let r;
      try { r = (await k.stats([s.id], Date.now() - 800 * k.DAY, "hour"))[s.id] || []; }
      catch (e) { $(".quilt").innerHTML = `<p>The history did not load: ${esc(e.message)}.</p>`; return; }
      const out = {};
      let lo = null, hi = null;
      for (const p of r) {
        if (p.mean == null) continue;
        const l = k.local(p.start), m = (out[l.month] ||= { cells: [], sum: 0, n: 0, days: new Date(+l.month.slice(0, 4), +l.month.slice(5), 0).getDate() });
        m.cells[(l.day - 1) * 24 + l.hour] = p.mean; m.sum += p.mean; m.n++;
        if (!lo || p.mean < lo.mean) lo = p;
        if (!hi || p.mean > hi.mean) hi = p;
      }
      cells.set(s.id, { out, lo, hi, n: r.length });
    }
    if (cur !== s) return;
    const { out, lo, hi, n } = cells.get(s.id);
    months = out;
    // Leave out months with less than one day of yarn.
    const keys = Object.keys(out).filter((m) => out[m].n >= 24).sort().reverse();
    $(".quilt").innerHTML = keys.map((m) => `<div class="sq"><canvas data-m="${m}" role="img" aria-label="${MN(m)}, average ${(out[m].sum / out[m].n).toFixed(0)} degrees"></canvas><b>${MN(m)} <small>${(out[m].sum / out[m].n).toFixed(0)}° average</small></b></div>`).join("");
    $(".rec").textContent = lo ? `${n.toLocaleString()} hours knitted. The coldest was ${lo.mean.toFixed(0)}° on ${k.fmt(lo.start, { month: "long", day: "numeric", year: "numeric" })}, around ${k.fmt(lo.start, { hour: "numeric" })}. The warmest was ${hi.mean.toFixed(0)}° on ${k.fmt(hi.start, { month: "long", day: "numeric", year: "numeric" })}, around ${k.fmt(hi.start, { hour: "numeric" })}.` : "This sensor has no history yet.";
    stitch();
  }
  const stitch = () => root.querySelectorAll(".quilt canvas").forEach((c) => knit(c, months[c.dataset.m]));
  k.on($(".quilt"), "pointermove", (e) => {
    const c = e.target.closest("canvas");
    if (!c) return void (tip.hidden = true);
    const b = c.getBoundingClientRect(), m = months[c.dataset.m];
    const q = Math.min(23, Math.max(0, Math.floor(((e.clientX - b.left) / b.width) * 24))), d = Math.min(m.days - 1, Math.max(0, Math.floor(((e.clientY - b.top) / b.height) * m.days)));
    const v = m.cells[d * 24 + q];
    tip.hidden = false;
    tip.textContent = `${k.fmt(new Date(`${c.dataset.m}-15T12:00:00Z`), { month: "short" })} ${d + 1}, ${q % 12 || 12} ${q < 12 ? "AM" : "PM"}: ${v == null ? "no reading" : v.toFixed(1) + "°"}`;
    tip.style.left = Math.max(110, Math.min(innerWidth - 110, e.clientX)) + "px"; tip.style.top = e.clientY + "px";
  });
  k.on($(".quilt"), "pointerleave", () => (tip.hidden = true));
  k.on(window, "scroll", () => (tip.hidden = true), { capture: true, passive: true });

  // ---- the furnace ----
  async function furnace() {
    const climate = Object.keys(k.h.states).find((id) => id.startsWith("climate.") && k.attr(id, "hvac_action"));
    const yard = src.find((s) => /yard/.test(s.id));
    if (!climate) { $(".burnt").textContent = "The thermostat does not report the furnace"; return; }
    const now = Date.now(), [h, o] = await Promise.all([k.history([climate], now - 12 * k.DAY, now, true), yard ? k.stats([yard.id], now - 12 * k.DAY, "hour") : {}]);
    const burn = {}, first = h[climate]?.[0], out = {};
    let last = {};
    const rows = (h[climate] || []).map((r) => { last = r.a || last; return [(r.lu ?? r.lc) * 1000, last.hvac_action === "heating"]; });
    rows.forEach(([t, on], i) => {
      const end = rows[i + 1]?.[0] ?? now;
      while (on && t < end) { // split at local midnights, to the minute
        const l = k.local(t), stop = Math.min(end, t + (24 - l.frac) * 36e5 + 1);
        burn[l.key] = (burn[l.key] || 0) + (stop - t) / 36e5; t = stop;
      }
    });
    (o[yard?.id] || []).forEach((p) => { const d = (out[k.local(p.start).key] ||= []); d.push(p.mean); });
    const start = first ? k.local((first.lu ?? first.lc) * 1000).key : "", today = k.local(now).key;
    const days = Array.from({ length: 11 }, (_, i) => now - (10 - i) * k.DAY).map((t) => ({ t, key: k.local(t).key })).filter((d) => d.key > start).map((d) => ({ ...d, b: Math.min(24, burn[d.key] || 0), o: out[d.key]?.length > 5 ? out[d.key].reduce((a, c) => a + c) / out[d.key].length : null }));
    const y = days.at(-2);
    $(".burnt").textContent = y ? `The furnace burned ${y.b.toFixed(0)} of 24 hours yesterday` : "The furnace";
    const w = 760, step = w / days.length, L = 250;
    $(".match").innerHTML = `<svg viewBox="0 0 ${w} 356" role="img" aria-label="${days.map((d) => `${k.date(d.t)} ${d.b.toFixed(1)} hours`).join(", ")}">${days.map((d, i) => {
      const x = (i + 0.5) * step, bl = (d.b / 24) * L, top = 40, live = d.key === today;
      const bend = Math.min(16, bl * 0.09) * (i % 2 ? 1 : -1);
      return `<path d="M${x} ${top + L}V${top + bl}" stroke="#d9b27c" stroke-width="13"/><path d="M${x + 3.5} ${top + L}V${top + bl}" stroke="#bd9159" stroke-width="5"/>
${bl > 1 ? `<path d="M${x} ${top + bl}Q${x} ${top + bl / 2} ${x + bend} ${top}" fill="none" stroke="#1b1a1d" stroke-width="${10}" stroke-linecap="round"/><circle cx="${x + bend}" cy="${top}" r="9" fill="#1b1a1d"/>` : `<ellipse cx="${x}" cy="${top}" rx="10" ry="13" fill="#ae3326"/>`}
${live ? `<path d="M${x} ${top + bl + 6}q-17-14-7-32 3 6 6 6 1-14 8-22 1 14 8 22 6 14-6 26z" fill="#e89342"/><path d="M${x + 1} ${top + bl + 4}q-9-8-3-18 4-2 5-8 8 12 4 22z" fill="#f7dd8f"/>` : ""}
<text x="${x}" y="${top + L + 22}" text-anchor="middle">${d.b.toFixed(d.b < 10 ? 1 : 0)} h</text><text class="q" x="${x}" y="${top + L + 41}" text-anchor="middle">${live ? "Today" : k.fmt(d.t, { weekday: "short" })}</text>${d.o == null ? "" : `<text class="q" x="${x}" y="${top + L + 59}" text-anchor="middle">${d.o.toFixed(0)}°</text>`}`;
    }).join("")}</svg><p style="margin-top:2px;font-size:15px">The lower number is the average temperature in the yard.</p>`;
    cost(days.filter((d) => d.key !== today && d.o != null));
  }
  function cost(d) {
    if (d.length < 5) { $(".cost").innerHTML = "<p>Five full days are needed to compare burn time with the weather.</p>"; return; }
    const mx = d.reduce((a, p) => a + p.o, 0) / d.length, my = d.reduce((a, p) => a + p.b, 0) / d.length;
    let sxy = 0, sxx = 0, syy = 0;
    d.forEach((p) => { sxy += (p.o - mx) * (p.b - my); sxx += (p.o - mx) ** 2; syy += (p.b - my) ** 2; });
    const m = sxy / sxx, r = sxy / Math.sqrt(sxx * syy), lo = Math.floor(Math.min(...d.map((p) => p.o)) / 5) * 5, hi = Math.ceil(Math.max(...d.map((p) => p.o)) / 5) * 5;
    const X = (v) => 36 + ((v - lo) / (hi - lo)) * 340, Y = (v) => 236 - (v / 24) * 220, line = (v) => Math.max(0, Math.min(24, my + m * (v - mx)));
    const strong = Math.abs(r) > 0.7;
    const res = d.map((p) => ({ ...p, e: p.b - line(p.o) })).sort((a, b) => a.e - b.e)[0];
    $(".cost").innerHTML = `<h2 style="font-size:clamp(24px,2.2vw,32px)">${m < 0 && strong ? `A degree colder outside costs about ${Math.round(-m * 60)} minutes of fire` : "The weather explains only part of the fire"}</h2>
<svg viewBox="0 0 390 276" role="img" aria-label="Burn hours against yard temperature" style="margin-top:14px">${[0, 6, 12, 18, 24].map((v) => `<path d="M36 ${Y(v)}H380" stroke="#1a283626"/><text class="q" x="28" y="${Y(v) + 5}" text-anchor="end">${v}</text>`).join("")}${Array.from({ length: (hi - lo) / 5 + 1 }, (_, i) => lo + i * 5).map((v) => `<text class="q" x="${X(v)}" y="258" text-anchor="middle">${v}°</text>`).join("")}
${strong ? `<path d="M${X(lo)} ${Y(line(lo))}L${X(hi)} ${Y(line(hi))}" stroke="#ae3326" stroke-width="2.5" stroke-dasharray="7 6"/>` : ""}${d.map((p) => `<circle cx="${X(p.o)}" cy="${Y(p.b)}" r="7" fill="#1a2836" stroke="#d3dfe4" stroke-width="2"><title>${k.date(p.t)}: ${p.o.toFixed(0)}° outside, ${p.b.toFixed(1)} hours</title></circle>`).join("")}<text x="${X(res.o)}" y="${Y(res.b) + 24}" text-anchor="middle">${k.fmt(res.t, { weekday: "short" })}</text></svg>
<p>Each dot is a day: hours burned against the temperature in the yard. ${strong ? "" : "If weather were the only cause, the dots would fall on a line. "}${res.e < -3 ? `${k.weekday(res.t)} burned about ${Math.abs(res.e).toFixed(0)} hours less than days like it. Sun, a wood fire or a full house can do that.` : ""}</p>`;
  }

  const usable = async () => {
    const got = await k.stats(src.map((s) => s.id), Date.now() - 800 * k.DAY, "month").catch(() => ({}));
    const list = src.filter((s) => got[s.id]?.length).sort((a, b) => got[b.id].length - got[a.id].length);
    $(".pick").innerHTML = list.map((s) => `<button data-id="${esc(s.id)}" aria-pressed="false">${esc(s.name)}</button>`).join("");
    if (list.length) choose(list.find((s) => s.name === "Thermostat") || list[0]);
  };
  const yesterday = async () => {
    const t = Date.now() - k.DAY, r = await k.stats(live.map((s) => s.id), t - 36e5, "hour");
    for (const s of live) { const p = r[s.id]?.reduce((a, q) => (Math.abs(q.start + 18e5 - t) < Math.abs((a?.start ?? 0) + 18e5 - t) ? q : a), null); if (p) before[s.id] = p.mean; }
    sweaters();
  };
  k.on($(".pick"), "click", (e) => { const s = src.find((q) => q.id === e.target.dataset.id); if (s) choose(s); });
  k.on($(".line"), "click", (e) => { const g = e.target.closest("[data-id]"); if (g) k.info(g.dataset.id); });
  k.on($(".line"), "keydown", (e) => { const g = e.target.closest("[data-id]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); k.info(g.dataset.id); } });
  let lw = 0;
  k.resize($(".quilt"), (w) => { if (w !== lw) { lw = w; stitch(); } });
  usable(); yesterday().catch(() => {}); furnace().catch((e) => ($(".burnt").textContent = `The furnace history did not load: ${e.message}`));
  k.every(9e5, () => furnace().catch(() => {}));
  return { update: sweaters };
}
