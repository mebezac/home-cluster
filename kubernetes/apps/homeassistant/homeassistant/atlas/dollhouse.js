// Dollhouse: a cutaway of the house. Rooms are areas; what is in them comes from the registry.
const CSS = `
:host{color:#fff7ea;font:500 16px/1.4 "Atlas Gabarito",system-ui,sans-serif}
*{box-sizing:border-box}
.wrap{position:relative;height:calc(100vh - var(--header-height,56px));min-height:560px;overflow:hidden;background:#131a3a}
.view{position:absolute;inset:0;overflow:hidden}
svg.world{display:block;width:100%;height:100%}
.say{position:absolute;left:clamp(16px,2.4vw,40px);top:clamp(14px,2.4vh,30px);max-width:min(400px,27vw);z-index:2;pointer-events:none;text-shadow:0 1px 14px #0b102ccc,0 0 2px #0b102c99}
.say h1{font-weight:700;font-size:clamp(38px,4.6vw,70px);line-height:.95;margin:0;letter-spacing:-.02em;font-variant-numeric:tabular-nums}
.say p{margin:10px 0 0;font-size:clamp(16px,1.25vw,20px);line-height:1.35;text-wrap:pretty}
.say .note{font-size:14px;opacity:.9}
.room{cursor:pointer;outline:none}
.room .edge{fill:none;stroke:#fff7ea;stroke-width:0;transition:stroke-width .15s}
.room:hover .edge,.room:focus-visible .edge,.room.sel .edge{stroke-width:5}
.nm{font-weight:700;font-size:17px;fill:#fff7ea}
.tp{font-weight:800;font-size:25px;fill:#fff7ea;font-variant-numeric:tabular-nums}
.tag{paint-order:stroke;stroke:#1b1730;stroke-width:4px;stroke-linejoin:round}
.dock{position:absolute;left:0;right:0;bottom:0;padding:10px clamp(16px,2.4vw,40px) 16px;background:linear-gradient(#0b102c00,#0b102ce6 45%);display:grid;grid-template-columns:auto 1fr auto;gap:16px;align-items:center}
button{font:inherit;color:inherit;border:0;cursor:pointer}
button:focus-visible,input:focus-visible{outline:3px solid #ffd27a;outline-offset:3px}
.pill{background:#fff7ea;color:#1b1f3d;font-weight:700;padding:10px 18px;border-radius:99px;min-width:92px;min-height:44px}
.pill.ghost{background:#fff7ea2b;color:#fff7ea}
.pill[aria-pressed=true]{background:#ffd27a;color:#1b1f3d}
.time{position:relative;height:60px}
.time canvas{position:absolute;inset:0;width:100%;height:100%;border-radius:8px}
.time input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:ew-resize}
.time:focus-within canvas{outline:3px solid #ffd27a;outline-offset:3px}
.key{position:absolute;right:0;top:-24px;display:flex;gap:14px;font-size:13px;text-shadow:0 1px 6px #0b102c}
.key span::before{content:"";display:inline-block;width:9px;height:9px;border-radius:9px;background:var(--c);margin-right:6px}
aside{position:absolute;right:clamp(12px,2vw,32px);top:clamp(12px,2vh,28px);width:min(372px,calc(100vw - 24px));max-height:calc(100% - 140px);overflow:auto;scrollbar-width:thin;scrollbar-color:#c9bfd0 transparent;background:#fff7ea;color:#241d35;border-radius:22px 22px 22px 6px;padding:20px 22px 22px}
aside[hidden]{display:none}
aside h2{font-size:32px;line-height:1;font-weight:800;margin:0 44px 4px 0;letter-spacing:-.01em}
aside .x{position:absolute;right:12px;top:12px;width:44px;height:44px;border-radius:44px;background:#241d3512;font-size:20px}
aside p{margin:2px 0 10px;color:#5d5470}
.ctl{padding:14px 0;border-top:2px solid #241d3514}
.ctl .top{display:flex;align-items:center;gap:12px;min-height:44px}
.ctl .top b{flex:1;font-weight:700;font-size:18px;min-width:0;overflow-wrap:anywhere}
.ctl .top b small{display:block;font-weight:500;font-size:14px;color:#5d5470}
.sw{width:64px;height:36px;border-radius:36px;background:#c9bfd0;position:relative;flex:none}
.sw::after{content:"";position:absolute;left:4px;top:4px;width:28px;height:28px;border-radius:28px;background:#fff;transition:transform .16s}
.sw[aria-checked=true]{background:#e2761b}
.sw[aria-checked=true]::after{transform:translateX(28px)}
.sw.sure{width:auto;height:44px;border-radius:12px;background:#b5301f;color:#fff;padding:0 14px;font-weight:700}
.sw.sure::after{display:none}
input[type=range].s{appearance:none;width:100%;height:44px;background:none;margin:0;cursor:pointer}
input.s::-webkit-slider-runnable-track{height:14px;border-radius:14px;background:linear-gradient(90deg,var(--f,#e2761b) var(--p,0%),#e3d9d6 var(--p,0%))}
input.s::-moz-range-track{height:14px;border-radius:14px;background:linear-gradient(90deg,var(--f,#e2761b) var(--p,0%),#e3d9d6 var(--p,0%))}
input.s::-webkit-slider-thumb{appearance:none;width:28px;height:28px;border-radius:28px;background:#241d35;margin-top:-7px;border:4px solid #fff7ea}
input.s::-moz-range-thumb{width:22px;height:22px;border-radius:28px;background:#241d35;border:4px solid #fff7ea}
.sws{display:flex;gap:8px}
.sws button{flex:1;height:44px;border-radius:12px;background:var(--c);color:#241d35;font-weight:700;font-size:14px}
.step{display:flex;align-items:center;gap:10px}
.step button{width:48px;height:48px;border-radius:48px;background:#241d35;color:#fff7ea;font-size:24px;font-weight:700}
.step output{font-size:44px;font-weight:800;min-width:92px;text-align:center;font-variant-numeric:tabular-nums}
.big{font-size:40px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1}
.spark{width:100%;height:56px;display:block;margin-top:6px;overflow:visible}
.cam{display:block;width:100%;border-radius:12px;aspect-ratio:16/9;object-fit:cover;background:#d8cdd0;cursor:pointer}
.act{background:#241d35;color:#fff7ea;border-radius:12px;font-weight:700;padding:0 14px;min-height:44px;min-width:44px}
.chips{display:none}
@media(min-width:821px) and (max-width:1400px){.wrap{display:flex;flex-direction:column}.say{position:relative;left:0;top:0;max-width:none;display:flex;gap:26px;align-items:center;padding:14px 28px 10px}.say h1{flex:none}.say p{margin:0;max-width:72ch}.view{position:relative;inset:auto;flex:1;min-height:0}}
@media(max-width:820px){
.wrap{height:auto;min-height:0;overflow:visible;padding-bottom:20px}
.view{position:relative;height:54vh;overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
svg.world{width:auto;height:100%;aspect-ratio:1760/900}
.say{position:relative;left:0;top:0;max-width:none;padding:16px 16px 12px}
.nm{font-size:23px}.tp{font-size:30px}
.dock{position:relative;background:none;grid-template-columns:1fr 1fr;padding-top:34px;gap:12px}
.time{grid-column:1/-1;grid-row:1}
aside{position:relative;right:0;top:0;width:auto;max-height:none;margin:12px 12px 0}
.chips{display:flex;flex-wrap:wrap;gap:8px;padding:12px 16px 0}
.chips button{background:#fff7ea24;border-radius:99px;padding:10px 14px;min-height:44px}
}
@media(prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
.steam path{animation:st 2.4s ease-in-out infinite}
@keyframes st{50%{transform:translateY(-6px);opacity:.3}}
.note path,.note circle{animation:st 1.5s ease-in-out infinite}
.flame{animation:fl .5s ease-in-out infinite alternate;transform-origin:50% 100%;transform-box:fill-box}
@keyframes fl{to{transform:scaleY(1.25)}}
`;
const R = (x, y, w, h, f, r = 0, extra = "") =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${extra}/>`;
const P = (d, f, extra = "") => `<path d="${d}" fill="${f}" ${extra}/>`;
const L = (d, s, w = 3, extra = "") =>
  `<path d="${d}" fill="none" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const C = (x, y, r, f, extra = "") => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${extra}/>`;
const frame = (x, y, w, h, c, art = "") => R(x, y, w, h, "#3a2a2c", 2) + R(x + 4, y + 4, w - 8, h - 8, c) + art;
const speaker = (x, y) => R(x, y, 20, 32, "#2a2630", 3) + C(x + 10, y + 21, 7, "#5c5566") + C(x + 10, y + 8, 3.5, "#5c5566");
const plant = (x, y, s = 1) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${P("M-11 0h22l-4 22h-14z", "#d08a5b")}${L("M0 0C-2-20-20-22-24-36M0 0C0-24 4-34 2-50M0 0C4-18 20-18 24-32", "#3d6b46", 5)}${C(-24, -38, 6, "#4f8557")}${C(2, -52, 7, "#5c9964")}${C(24, -34, 6, "#4f8557")}</g>`;

// x, y, w, h, wall, trim, lamp [x, y], furniture. Local origin: top left of the room.
const ROOMS = {
  main_bedroom: { b: [430, 270, 250, 190], wall: "#7e4b66", pat: "#8d5874", lamp: [208, 96], art: (w, h) =>
    frame(92, 40, 52, 36, "#e9b872", P("M96 72l16-18 10 10 8-8 10 16z", "#7e4b66")) +
    R(24, h - 92, 12, 80, "#4a2d33", 4) + R(30, h - 46, 142, 24, "#e9ddd3", 4) + P(`M62 ${h - 52}q54-12 110 0v32H62z`, "#d1743f") +
    P(`M36 ${h - 62}q22-8 34 4v14H36z`, "#fff7ea") + R(34, h - 24, 138, 10, "#4a2d33", 2) + R(36, h - 14, 8, 14, "#4a2d33") + R(160, h - 14, 8, 14, "#4a2d33") +
    R(190, h - 52, 42, 52, "#5b3a2e", 3) + R(196, h - 44, 30, 14, "#74503f", 2) + L("M208 138v-26", "#e9ddd3", 4) + P("M192 112l8-24h16l8 24z", "#ffe0a3") },
  blue_room: { b: [680, 270, 250, 190], wall: "#3f6f9b", pat: "#4b7ca8", lamp: [66, 60], art: (w, h) =>
    L("M66 0v36", "#1f2d44", 3) + P("M46 60q20-34 40 0z", "#ffe0a3") +
    R(108, h - 76, 122, 8, "#e0b27a", 2) + R(114, h - 68, 7, 68, "#a87a49") + R(218, h - 68, 7, 68, "#a87a49") +
    R(138, h - 128, 66, 42, "#1f2433", 3) + R(143, h - 123, 56, 32, "#89c4d9") + R(168, h - 86, 8, 10, "#1f2433") +
    P(`M52 ${h - 74}h36v32h16v8H52z`, "#d1743f") + L(`M76 ${h - 34}v20M58 ${h}l18-14 18 14`, "#1f2433", 5) +
    frame(18, 82, 26, 34, "#f0d9a8") + R(210, 32, 26, 4, "#e0b27a") + [0, 6, 12, 18].map((i) => R(211 + i, 14 + (i % 4), 5, 18 - (i % 4), ["#e9b872", "#d1743f", "#fff7ea", "#8fb8ac"][i / 6])).join("") },
  spare_oom: { b: [930, 270, 240, 190], wall: "#c08a35", pat: "#cc9843", lamp: [40, 90], art: (w, h) =>
    R(84, 24, 72, 82, "#f4ead6", 3) + R(90, 30, 28, 70, "#a6d0de", 1, 'class="pane"') + R(122, 30, 28, 70, "#a6d0de", 1, 'class="pane"') +
    P(`M66 ${h - 56}q0-22 20-22h94q20 0 20 22v34H66z`, "#5b7d63") + R(56, h - 50, 22, 40, "#4c6b54", 8) + R(188, h - 50, 22, 40, "#4c6b54", 8) + R(66, h - 12, 8, 12, "#3a2a2c") + R(192, h - 12, 8, 12, "#3a2a2c") +
    R(20, h - 58, 36, 58, "#6d4530", 3) + speaker(28, h - 90) },
  front_room: { b: [430, 470, 160, 220], wall: "#56765a", pat: "#628466", lamp: [80, 70], art: (w, h) =>
    P(`M18 ${h - 84}h104q10 0 10 12v14H18z`, "#2a2024") + R(18, h - 60, 118, 10, "#2a2024") + R(30, h - 62, 102, 7, "#fffaf0") +
    [38, 46, 60, 68, 76, 90, 98, 112, 120].map((x) => R(x, h - 62, 4, 4, "#2a2024")).join("") +
    R(22, h - 50, 8, 50, "#2a2024") + R(124, h - 50, 8, 50, "#2a2024") + R(56, h - 24, 40, 7, "#8e3b2f", 3) + R(60, h - 17, 5, 17, "#3a2a2c") + R(87, h - 17, 5, 17, "#3a2a2c") +
    frame(48, 66, 58, 42, "#e6c98f", C(77, 86, 10, "#d1743f")) + plant(34, h - 106, 0.62) },
  living_room: { b: [590, 470, 170, 220], wall: "#a84e38", pat: "#b65b43", lamp: [146, 88], art: (w, h) =>
    R(16, h - 54, 78, 54, "#6d4530", 3) + R(20, h - 34, 34, 30, "#4c2f22") + [0, 5, 10, 15, 20, 25].map((i) => R(22 + i, h - 32, 4, 28, ["#e9b872", "#8fb8ac", "#fff7ea", "#3f6f9b", "#d1743f", "#e9ddd3"][i / 5])).join("") +
    R(22, h - 66, 62, 12, "#d9b98c", 2) + `<g class="disc">` + P(`M30 ${h - 68}a22 5 0 0 0 44 0a22 5 0 0 0-44 0`, "#1c1820") + C(52, h - 68, 3, "#e9b872") + `</g>` + L(`M80 ${h - 76}l-14 7`, "#e9ddd3", 3) +
    P(`M106 ${h - 66}q0-14 14-14h28q12 0 12 14v44h-54z`, "#e0a04a") + R(100, h - 42, 14, 32, "#c98a37", 6) + R(150, h - 42, 14, 32, "#c98a37", 6) +
    frame(34, 70, 40, 50, "#e9ddd3", P("M42 112q12-34 24 0z", "#56765a")) },
  dining_room: { b: [760, 470, 130, 220], wall: "#c99b56", pat: "#d3a865", lamp: [65, 84], art: (w, h) =>
    L("M65 0v52", "#3a2a2c", 3) + P("M41 78q24-46 48 0z", "#8e3b2f") + R(16, h - 66, 98, 9, "#6d4530", 3) + R(60, h - 57, 10, 50, "#6d4530") + R(44, h - 8, 42, 8, "#6d4530", 3) +
    P(`M52 ${h - 66}q13 12 26 0z`, "#e9ddd3") + C(60, h - 70, 5, "#d1743f") + C(69, h - 71, 5, "#e9b872") + L(`M14 ${h}v-40h20v40M14 ${h - 40}v-40`, "#3a2a2c", 5) + speaker(98, h - 98) },
  kitchen: { b: [890, 470, 170, 220], wall: "#7fae9f", pat: "#8dbaac", lamp: [96, 74], art: (w, h) =>
    R(12, 62, 50, 44, "#f4ead6", 3) + L("M37 66v36", "#c9b99c", 2) + R(8, h - 70, 154, 9, "#f4ead6", 2) + R(12, h - 61, 100, 61, "#3d5f63") + L(`M45 ${h - 56}v50M78 ${h - 56}v50`, "#2f4a4d", 2) +
    R(114, h - 61, 46, 61, "#d9d4cc", 2) + R(120, h - 48, 34, 28, "#3b3a40", 4) + [122, 132, 142, 152].map((x) => C(x, h - 55, 2.4, "#3b3a40")).join("") +
    R(24, h - 114, 34, 44, "#26232c", 4) + R(28, h - 98, 26, 22, "#4a4552", 2) + P(`M32 ${h - 78}h18l-2-13h-14z`, "#8a4f2c") + speaker(78, h - 102) },
  stupid_room: { b: [1060, 470, 110, 220], wall: "#8f7ea6", pat: "#9c8cb2", lamp: [55, 76], art: (w, h) =>
    R(14, h - 44, 42, 44, "#c69a63", 2) + L(`M14 ${h - 26}h42M35 ${h - 44}v18`, "#9a7443", 3) + R(24, h - 76, 34, 32, "#d6ac75", 2) + L(`M24 ${h - 62}h34`, "#9a7443", 3) +
    L(`M88 ${h}l-14-110`, "#5b3a2e", 5) + P(`M66 ${h - 112}l18-3 4 28-20 3z`, "#e9ddd3") + R(68, h - 24, 28, 24, "#3f6f9b", 3) },
  basement: { b: [430, 716, 740, 132], wall: "#746d68", pat: "#817a74", lamp: [370, 40], art: (w, h) =>
    R(56, h - 100, 62, 100, "#b9b3aa", 4) + R(66, h - 44, 42, 26, "#2a2024", 3) + L(`M87 ${h - 100}v-32M118 ${h - 80}h40v-52`, "#8d867e", 12) +
    `<g class="fire">${P(`M74 ${h - 20}q3-18 8-8q4-18 9-2q7-10 9 10z`, "#ff9b3d", 'class="flame"')}</g>` +
    R(530, h - 48, 150, 8, "#a87a49", 2) + R(540, h - 40, 8, 40, "#6d4530") + R(662, h - 40, 8, 40, "#6d4530") +
    L(`M572 ${h - 50}v-56M640 ${h - 50}v-56M568 ${h - 106}h76`, "#d9d4cc", 5) + R(566, h - 54, 80, 6, "#3b3a40", 2) + `<g class="print"></g>` +
    C(612, h - 114, 11, "#d1743f") + C(612, h - 114, 4, "#3a2a2c") + R(300, h - 52, 58, 52, "#e9ddd3", 4) + C(329, h - 24, 16, "#8aa9b5") + C(329, h - 24, 10, "#5e7f8c") + R(364, h - 52, 58, 52, "#e9ddd3", 4) + C(393, h - 24, 16, "#b9a99a") },
};
const OUT = { front_porch: [276, 470, 154, 246], side_porch: [1170, 500, 96, 216], back_yard: [1270, 600, 128, 116], garage: [1408, 500, 240, 216] };
const CAMS = { garage: "garage", side_porch: "side_porch", front_porch: "front_porch", fish_cam: "back_yard" };
const SPOT = { garage: 1440, side_porch: 1190, front_porch: 318, back_yard: 1300 };
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const list = (a) => (a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1));
const mix = (a, b, t) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - t) + parseInt(b.substr(i, 2), 16) * t).toString(16).padStart(2, "0")).join("");
const SKY = [[-18, "#0a1030", "#1d2450"], [-9, "#141c4c", "#4b3b76"], [-3, "#2f4180", "#d98068"], [4, "#4d80c0", "#f6c796"], [14, "#4f9cda", "#cfe6ee"], [60, "#3b93dc", "#bfe2f2"]];
function sky(alt) {
  let i = 0;
  while (i < SKY.length - 2 && alt > SKY[i + 1][0]) i++;
  const [a, b] = [SKY[i], SKY[i + 1]];
  const t = Math.max(0, Math.min(1, (alt - a[0]) / (b[0] - a[0])));
  return [mix(a[1], b[1], t), mix(a[2], b[2], t)];
}
const DOG = (c) => `${P("M4-20q14-8 30-4l8-12 6 8 9 4-3 8-11 1-3 15h-5l-1-11q-10 3-18 0l-3 11h-5l1-15z", c)}${L("M5-19q-8-2-7-11", c, 5)}`;
const CAT = `${P("M4-14q10-6 20-2l5-9 4 5 5-5 1 9-5 6-3 11h-4l-1-8h-12l-2 8H8l1-9z", "#1f1b28")}${L("M5-13q-9-3-5-16", "#1f1b28", 4)}`;
const MAN = (c) => `${C(12, -62, 9, "#e7b48f")}${P("M3-52q9-6 18 0l2 28h-4l-1 24h-5l-1-20-1 20h-5L5-24H1z", c)}`;

export function mount(root, k) {
  k.font("Atlas Gabarito");
  const { esc } = k;
  const phone = matchMedia("(max-width:820px)");
  const areaName = (a) => (k.h.areas?.[a]?.name || a.replaceAll("_", " ")).replace(/^\w/, (c) => c.toUpperCase());
  let sel = null, at = null, hist = {}, playing = 0, dragging = false, cam = [0, 0, 1760, 1000], sureId = null, camUrl = "", panelKey = "";

  const roomSvg = Object.entries(ROOMS).map(([id, r]) => {
    const [x, y, w, h] = r.b;
    return `<g class="room" data-room="${id}" role="button" tabindex="0" aria-label="${esc(areaName(id))}" transform="translate(${x} ${y})">
<clipPath id="c-${id}"><rect width="${w}" height="${h}"/></clipPath><g clip-path="url(#c-${id})">
${R(0, 0, w, h, r.wall)}<rect width="${w}" height="${h}" fill="url(#p-${id})"/>${id === "basement" ? "" : R(0, h - 8, w, 8, "#5b3a2e")}${r.art(w, h)}
<rect class="dark" width="${w}" height="${h}" fill="#0d1033"/><circle class="glow" cx="${r.lamp[0]}" cy="${r.lamp[1]}" r="${Math.max(w, h) * 0.95}" fill="url(#glow)" style="mix-blend-mode:screen"/>
<circle class="bulb" cx="${r.lamp[0]}" cy="${r.lamp[1]}" r="7" fill="#fff3cf"/></g>
<g class="fx"></g><text class="nm tag" x="10" y="22">${esc(areaName(id))}</text><text class="tp tag" x="10" y="47"></text><rect class="edge" x="2" y="2" width="${w - 4}" height="${h - 4}"/></g>`;
  }).join("");
  const outSvg = Object.entries(OUT).map(([id, [x, y, w, h]]) =>
    `<g class="room" data-room="${id}" role="button" tabindex="0" aria-label="${esc(areaName(id))}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/><rect class="edge" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><text class="nm tag" x="${x + 10}" y="${y + 22}">${esc(areaName(id))}</text><text class="tp tag" x="${x + 10}" y="${y + 47}"></text></g>`).join("");
  // Bulbs hang from the eaves: gable left, gable right, porch.
  const string = [[[392, 272], [800, 92]], [[800, 92], [1208, 272]], [[268, 470], [428, 446]]].flatMap(([a, b]) => {
    const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 27);
    return Array.from({ length: n + 1 }, (_, i) => [a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n + 10 + (i % 2) * 4]);
  });
  const bulbs = ["#ff5a4d", "#ffd257", "#5fd08a", "#5fb4ff", "#ff9de0"];
  const seed = (i) => { const s = Math.sin(i * 127.1) * 43758.5; return s - Math.floor(s); };
  const siding = Array.from({ length: 14 }, (_, i) => `M418 ${284 + i * 30}h764`).join("");
  root.innerHTML = `<style>${CSS}</style><div class="wrap"><div class="say"><h1></h1><p></p></div>
<div class="view"><svg class="world" viewBox="0 0 1760 1000" preserveAspectRatio="xMidYMax slice" aria-label="The house in cross-section">
<defs><radialGradient id="glow"><stop offset="0" stop-color="var(--lamp,#ffc36b)" stop-opacity=".95"/><stop offset=".35" stop-color="var(--lamp,#ffc36b)" stop-opacity=".42"/><stop offset="1" stop-color="var(--lamp,#ffc36b)" stop-opacity="0"/></radialGradient>
<linearGradient id="sky" x2="0" y2="1"><stop class="s0"/><stop class="s1" offset="1"/></linearGradient>
${Object.entries(ROOMS).map(([id, r], i) => `<pattern id="p-${id}" width="${[22, 26, 24, 30, 28, 20, 24, 24, 44][i]}" height="${[22, 26, 12, 30, 28, 40, 24, 24, 24][i]}" patternUnits="userSpaceOnUse">${[C(11, 11, 2.6, r.pat), L("M0 13h26M13 0v26", r.pat, 2), R(0, 0, 24, 5, r.pat), P("M15 5q9 10 0 20q-9-10 0-20", r.pat), L("M0 28L28 0", r.pat, 3), R(0, 0, 8, 40, r.pat), R(1, 1, 22, 22, r.pat, 2), P("M12 4l4 8-4 8-4-8z", r.pat), L("M0 1h44M0 13h44M10 1v12M32 13v12", r.pat, 2)][i]}</pattern>`).join("")}</defs>
<rect x="-400" y="-300" width="2560" height="1100" fill="url(#sky)"/>
<g class="stars">${Array.from({ length: 110 }, (_, i) => C((seed(i) * 1760).toFixed(0), (seed(i + 200) * 470).toFixed(0), (0.8 + seed(i + 400) * 1.8).toFixed(1), "#fff7ea", `opacity="${(0.4 + seed(i + 600) * 0.6).toFixed(2)}"`)).join("")}</g>
<circle class="sun" r="40" fill="#ffe3a0"/><g class="luna"><circle r="30" fill="#f6efd9" opacity=".12"/><path fill="#f6efd9"/></g>
<g class="out">${P("M-400 660q160-90 330-50t300-20 300 10 500-20 500 20 700-10v320h-2630z", "#5e7f72")}
${[[84, 0.9], [180, 0.7], [1330, 0.72], [1700, 1.05]].map(([x, s]) => `<g transform="translate(${x} 704) scale(${s})">${L("M0 0V-150M0-70l-40-60M0-90l44-56M-22-103l-34-14M24-120l36-6M0-150l-22-50M0-150l24-44", "#4d3a38", 9)}</g>`).join("")}
${P("M-400 700h2560v300h-2560z", "#6d7f4d")}${P("M-400 712h2560v300h-2560z", "#57433a")}${P("M1408 700h352v14h-352z", "#b9b2a8")}
<ellipse cx="1330" cy="708" rx="40" ry="8" fill="#41616b"/>${[1280, 1300, 1376, 1392].map((x) => `<ellipse cx="${x}" cy="705" rx="9" ry="4" fill="#b9b2a8"/>`).join("")}
${P("M1396 560L1528 490l132 70z", "#5a4a55")}${R(1410, 558, 236, 144, "#ddd3c4")}${R(1440, 586, 176, 116, "#f1e9dc", 3)}${L("M1440 614h176M1440 642h176M1440 670h176", "#cbbfae", 3)}
${P("M258 470L430 440v36H262z", "#5a4a55")}${R(272, 690, 160, 14, "#6b4b41")}${[282, 412].map((x) => R(x, 476, 14, 214, "#f4ead6")).join("")}${R(296, 654, 116, 5, "#f4ead6")}
${L("M330 476v150M392 476v150", "#4d3a38", 2.5)}${R(322, 626, 78, 7, "#7f9b6b", 2)}${R(322, 600, 78, 6, "#7f9b6b", 2)}${R(322, 612, 78, 5, "#7f9b6b", 2)}
${P("M1170 500l104 26v10h-104z", "#5a4a55")}${R(1170, 690, 98, 14, "#6b4b41")}${R(1252, 534, 12, 156, "#f4ead6")}
${R(1010, 120, 46, 110, "#8e4b3c")}${R(1004, 112, 58, 14, "#6f382c")}${P("M380 276L800 84l420 192z", "#5a4a55")}${P("M470 268L800 118l330 150z", "#7b6672")}
${R(414, 268, 772, 436, "#ddd3c4")}${L(siding, "#c9bdab", 2)}${R(414, 700, 772, 164, "#8d857d")}</g>
<g class="room attic" data-room="house" role="button" tabindex="0" aria-label="Whole house"><path class="edge" d="M470 268L800 118l330 150z" style="fill:#0000"/><text class="nm tag" x="800" y="186" text-anchor="middle">Whole house</text><text class="tp tag" x="800" y="222" text-anchor="middle"></text><text class="nm tag hv" x="800" y="250" text-anchor="middle"></text></g>
${roomSvg}${outSvg}
<g class="string">${L("M392 272L800 92l408 180M268 470l160-24", "#263a2c", 3)}${string.map(([x, y], i) => `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="5.5" fill="${bulbs[i % 5]}"/><circle class="halo" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="15" fill="${bulbs[i % 5]}" opacity=".28"/>`).join("")}</g>
<g class="who"></g></svg></div>
<div class="chips"></div><aside hidden aria-live="off"></aside>
<div class="dock"><button class="pill play">Play day</button><div class="time"><div class="key"><span style="--c:#ffd27a">Lamps</span><span style="--c:#ff9a5c">Dogs</span><span style="--c:#ff7fb4">Cats</span><span style="--c:#b9d4ff">People</span></div><canvas></canvas><input type="range" min="0" max="1440" value="1440" step="1" aria-label="Time in the last 24 hours"></div><button class="pill ghost live">Live</button></div></div>`;
  const $ = (s) => root.querySelector(s);
  const svg = $("svg.world"), aside = $("aside"), track = $(".time input");
  $(".chips").innerHTML = ["house", ...Object.keys(ROOMS), ...Object.keys(OUT)].map((r) => `<button data-room="${r}">${r === "house" ? "Whole house" : esc(areaName(r))}</button>`).join("");

  // ---- what is in the house ----
  const ids = Object.keys(k.h.states);
  // A lamp or switch with no area still says where it is in its name: bulb_x_bedroom.
  const home = (id) => k.area(id) || (/^light\./.test(id) ? Object.keys(ROOMS).find((a) => id.split("_").includes(a.split("_").at(-1)) && a !== "blue_room") : null);
  const usable = (id) => !k.h.entities?.[id]?.hidden && k.st(id) != null;
  const inArea = (a) => ids.filter((id) => home(id) === a);
  const lamps = (a) => inArea(a).filter((id) => id.startsWith("light.") && !/_led$|chamber/.test(id));
  const temp = (a) => inArea(a).find((id) => id.startsWith("sensor.") && k.attr(id, "device_class") === "temperature" && !/^sensor\.(a1_|plug)|internal|bambu/.test(id) && k.num(id) != null);
  const humid = (a) => inArea(a).find((id) => id.startsWith("sensor.") && k.attr(id, "device_class") === "humidity" && k.num(id) != null);
  const players = (a) => {
    const all = inArea(a).filter((id) => id.startsWith("media_player.") && usable(id));
    return all.filter((id) => k.st(id) === "playing").concat(all.filter((id) => k.attr(id, "mass_player_type")), all).slice(0, 1);
  };
  const outlets = (a) => inArea(a).filter((id) => id.startsWith("switch.") && k.attr(id, "device_class") === "outlet" && usable(id));
  const phones = ids.filter((id) => /_ble_area$/.test(id));
  const climate = ids.find((id) => id.startsWith("climate.") && usable(id));
  const xmas = "switch.christmas_lights";
  const pets = ids.filter((id) => /^sensor\.frigate_(?!other_).+_last_camera$/.test(id));
  const seen = (camera, kind) => `binary_sensor.${camera}_${kind}_occupancy`;
  const occ = Object.keys(CAMS).flatMap((c) => ["dog", "cat", "person"].map((x) => seen(c, x))).filter((id) => k.h.states[id]);
  const allLamps = Object.keys(ROOMS).flatMap(lamps);
  const temps = Object.fromEntries([...Object.keys(ROOMS), ...Object.keys(OUT)].map((a) => [a, temp(a)]));
  const printer = ids.find((id) => /^sensor\.a1_.+_print_progress$/.test(id));
  const printing = ids.find((id) => /^sensor\.a1_.+_print_status$/.test(id));
  const tracked = [...new Set([...allLamps, ...phones, ...pets, ...occ, ...Object.values(temps), ...Object.keys(ROOMS).flatMap(players), xmas, printer, printing, "binary_sensor.aiden_brewing"].filter((id) => id && k.h.states[id]))];

  const load = async () => {
    const end = Date.now(), start = end - k.DAY;
    const [a, b] = await Promise.all([k.history(tracked, start, end), climate ? k.history([climate], start, end, true) : {}]);
    hist = {};
    for (const [id, rows] of Object.entries(a)) hist[id] = rows.map((r) => [(r.lu ?? r.lc) * 1000, r.s]);
    let last = {};
    hist.heat = (b[climate] || []).map((r) => { last = r.a || last; return [(r.lu ?? r.lc) * 1000, last.hvac_action === "heating" ? "on" : "off", last.current_temperature]; });
    drawTrack();
    panelKey = "";
    paint();
  };
  // State of an entity at the shown time.
  const row = (id) => {
    const h = hist[id];
    if (!h?.length) return null;
    let lo = 0, hi = h.length - 1;
    while (lo < hi) { const m = (lo + hi + 1) >> 1; h[m][0] <= at ? (lo = m) : (hi = m - 1); }
    return h[lo];
  };
  const S = (id) => {
    if (!id) return null;
    if (at == null) return k.st(id);
    const v = row(id)?.[1];
    return v == null || v === "unavailable" || v === "unknown" ? null : v;
  };
  const on = (id) => S(id) === "on";
  const heating = () => (at == null ? k.attr(climate, "hvac_action") === "heating" : row("heat")?.[1] === "on");
  const hall = () => (at == null ? k.attr(climate, "current_temperature") : row("heat")?.[2]);
  const deg = (v) => (v == null || !Number.isFinite(+v) ? "" : `${Math.round(+v)}°`);
  const areaOf = (name) => Object.keys(k.h.areas || {}).find((a) => k.h.areas[a].name === name);

  function paint() {
    const t = at ?? Date.now();
    const sun = k.sun(t), [s0, s1] = sky(sun.alt);
    $(".s0").setAttribute("stop-color", s0);
    $(".s1").setAttribute("stop-color", s1);
    $(".wrap").style.background = phone.matches ? s0 : "";
    const dark = Math.max(0, Math.min(1, (6 - sun.alt) / 14));
    $(".stars").setAttribute("opacity", dark);
    $(".out").style.filter = `brightness(${(1 - 0.62 * dark).toFixed(2)}) saturate(${(1 - 0.25 * dark).toFixed(2)}) hue-rotate(${(dark * 12).toFixed(0)}deg)`;
    const across = (az) => 130 + ((((az % 360) + 360) % 360 - 60) / 240) * 1500;
    $(".sun").setAttribute("transform", `translate(${across(sun.az)} ${600 - sun.alt * 8.5})`);
    const m = k.moon(t);
    const luna = $(".luna");
    luna.setAttribute("opacity", dark);
    luna.setAttribute("transform", `translate(${Math.max(700, Math.min(1640, across(sun.az + 180 - (m - 0.5) * 120)))} 96)`);
    // Lit limb plus an elliptical terminator; waxing is lit on the right.
    const cos = Math.cos(m * 2 * Math.PI), wax = m < 0.5 ? 1 : 0;
    luna.querySelector("path").setAttribute("d", `M0-30A30 30 0 0 ${wax} 0 30A${Math.abs(cos * 30).toFixed(1)} 30 0 0 ${(cos > 0) === !!wax ? 0 : 1} 0-30`);
    $(".string").setAttribute("opacity", on(xmas) ? 1 : 0.25);
    root.querySelectorAll(".halo").forEach((h) => h.setAttribute("visibility", on(xmas) ? "visible" : "hidden"));

    const people = phones.map((id) => ({ name: (k.attr(id, "friendly_name") || "Someone").split(" ")[0], area: at == null ? k.attr(id, "area_id") : areaOf(S(id)) })).filter((p) => p.area);
    for (const [id, r] of Object.entries(ROOMS)) {
      const g = root.querySelector(`.room[data-room="${id}"]`);
      const lit = lamps(id).filter(on);
      const c = at == null && lit[0] && k.attr(lit[0], "rgb_color");
      const b = at == null && lit[0] ? (k.attr(lit[0], "brightness") ?? 255) / 255 : 1;
      const below = id === "basement" ? 0.42 : 0;
      g.style.setProperty("--lamp", c ? `rgb(${c})` : "#ffc36b");
      g.querySelector(".dark").setAttribute("opacity", lit.length ? 0.12 + 0.2 * dark : Math.max(below, 0.66 * dark));
      g.querySelector(".glow").setAttribute("opacity", lit.length ? (0.35 + 0.65 * dark) * (0.45 + 0.55 * b) : 0);
      g.querySelector(".bulb").setAttribute("opacity", lit.length ? 1 : 0);
      const [, , w, h] = r.b;
      let fx = "";
      people.filter((p) => p.area === id).forEach((p, i) => { fx += `<g transform="translate(${w - 40 - i * 30} ${h - 8})">${MAN("#2f5d8c")}<text class="nm tag" x="12" y="-80" text-anchor="middle">${esc(p.name)}</text></g>`; });
      if (players(id).some((x) => S(x) === "playing")) fx += `<g class="note" transform="translate(${w / 2} ${h - 108})">${L("M0 0v-20l14-4v20", "#fff7ea", 3)}${C(-4, 1, 5, "#fff7ea")}${C(10, -3, 5, "#fff7ea")}</g>`;
      if (id === "kitchen" && on("binary_sensor.aiden_brewing")) fx += `<g class="steam">${L("M34 100q-8-8 0-16t0-16M46 100q-8-8 0-16t0-16", "#fff7ea", 3)}</g>`;
      g.querySelector(".fx").innerHTML = fx;
      g.querySelector(".tp").textContent = deg(S(temps[id]));
    }
    for (const id of Object.keys(OUT)) root.querySelector(`.room[data-room="${id}"] .tp`).textContent = deg(S(temps[id]));
    $(".fire").setAttribute("visibility", heating() ? "visible" : "hidden");
    const pr = +S(printer) || 0;
    $(".print").innerHTML = pr ? R(590, 78 - pr * 0.26, 34, pr * 0.26, "#e9b872", 1) : "";
    $(".attic .tp").textContent = `${deg(hall())}${at == null && k.attr(climate, "temperature") ? `, set to ${deg(k.attr(climate, "temperature"))}` : ""}`;
    $(".attic .hv").textContent = heating() ? "Furnace burning" : "Furnace resting";

    // ---- animals and people outside ----
    let who = "";
    const outside = [];
    for (const [camera, area] of Object.entries(CAMS)) {
      let x = SPOT[area];
      const y = area === "back_yard" ? 704 : area === "garage" ? 712 : 690;
      if (on(seen(camera, "dog"))) {
        const p = pets.find((id) => (S(id) || "").toLowerCase().replaceAll(" ", "_") === camera || areaOf(S(id)) === area);
        const n = p ? cap(p.slice(15, -12).replaceAll("_", " ")) : "A dog";
        who += `<g transform="translate(${x} ${y}) scale(1.25)">${DOG("#a9502a")}</g>${p ? `<text class="nm tag" x="${x + 30}" y="${y - 54}" text-anchor="middle">${esc(n)}</text>` : ""}`;
        outside.push([n, area]); x += 74;
      }
      if (on(seen(camera, "cat"))) { who += `<g transform="translate(${x} ${y}) scale(1.2)">${CAT}</g>`; outside.push(["A cat", area]); x += 54; }
      if (on(seen(camera, "person"))) { who += `<g transform="translate(${x} ${y}) scale(1.15)">${MAN("#8e3b2f")}</g>`; outside.push(["Somebody", area]); }
    }
    $(".who").innerHTML = who;

    // ---- the sentence ----
    const say = [];
    const lit = Object.keys(ROOMS).filter((a) => lamps(a).some(on));
    say.push(lit.length ? `Lamp${lit.length > 1 ? "s" : ""} on in the ${list(lit.map(areaName))}.` : Object.keys(ROOMS).flatMap(lamps).some((id) => S(id) == null) ? "No lamp is on, but some do not answer." : "Every lamp is off.");
    for (const p of people) say.push(`${p.name}’s phone is in the ${areaName(p.area)}.`);
    const where = { garage: "by the garage", side_porch: "on the side porch", front_porch: "on the front porch", back_yard: "in the back yard" };
    for (const [n, a] of outside) say.push(`${n} is ${where[a]}.`);
    if (!outside.length) say.push("Nobody is on camera outside.");
    const music = Object.keys(ROOMS).filter((a) => players(a).some((x) => S(x) === "playing"));
    if (music.length) say.push(`Music in the ${list(music.map(areaName))}.`);
    if (on("binary_sensor.aiden_brewing")) say.push("Coffee is brewing.");
    if (S(printing) === "running") say.push(`The printer is ${Math.round(pr)}% done.`);
    $(".say h1").textContent = k.time(t);
    const text = say.join(" ") + (sun.guess ? '<br><span class="note">The sun is estimated from the time zone, because the home location in Home Assistant is wrong.</span>' : "");
    if ($(".say p").innerHTML !== text) $(".say p").innerHTML = text;
    $(".live").setAttribute("aria-pressed", at == null);
    if (at == null) track.value = 1440;
    drawHead();
    panel();
  }

  // ---- timeline ----
  const tc = $(".time canvas");
  let base = null, tw = 0;
  function drawTrack() {
    tw = tc.clientWidth;
    if (!tw) return;
    const x = k.canvas(tc, tw, 60, true), end = Date.now(), start = end - k.DAY;
    for (let i = 0; i < tw; i += 3) {
      const [a, b] = sky(k.sun(start + (i / tw) * k.DAY).alt);
      const g = x.createLinearGradient(0, 0, 0, 60);
      g.addColorStop(0, a); g.addColorStop(1, b);
      x.fillStyle = g; x.fillRect(i, 0, 3, 60);
    }
    x.fillStyle = "#0b102c66"; x.fillRect(0, 0, tw, 40);
    const lane = (idl, y, c) => {
      x.fillStyle = c;
      for (const id of idl) (hist[id] || []).forEach(([t, s], i, h) => {
        if (s !== "on") return;
        const a = Math.max(0, ((t - start) / k.DAY) * tw), b = (((h[i + 1]?.[0] ?? end) - start) / k.DAY) * tw;
        x.beginPath(); x.roundRect(a, y, Math.max(2.5, b - a), 5, 2.5); x.fill();
      });
    };
    lane(allLamps, 6, "#ffd27a");
    lane(occ.filter((i) => /_dog_/.test(i)), 15, "#ff9a5c");
    lane(occ.filter((i) => /_cat_/.test(i)), 24, "#ff7fb4");
    lane(occ.filter((i) => /_person_/.test(i)), 33, "#b9d4ff");
    x.font = '600 12px "Atlas Gabarito"'; x.textAlign = "center";
    for (let t = Math.ceil(start / 36e5) * 36e5; t < end; t += 36e5) {
      if (k.local(t).hour % (tw < 500 ? 6 : 3)) continue;
      const px = ((t - start) / k.DAY) * tw;
      if (px < 24 || px > tw - 24) continue;
      x.lineWidth = 3; x.strokeStyle = "#0b102caa"; x.fillStyle = "#fff7ea";
      const s = k.fmt(t, { hour: "numeric" });
      x.strokeText(s, px, 54); x.fillText(s, px, 54);
    }
    base = x.getImageData(0, 0, tc.width, tc.height);
    drawHead();
  }
  function drawHead() {
    if (!base) return;
    const x = tc.getContext("2d");
    x.putImageData(base, 0, 0);
    x.fillStyle = "#fff"; x.fillRect(Math.min(tw - 4, Math.max(0, (track.value / 1440) * tw - 2)), 0, 4, 60);
  }
  const seek = (v) => { at = v >= 1440 ? null : Date.now() - k.DAY + v * 6e4; paint(); };
  k.on(track, "input", () => { stop(); seek(+track.value); });
  const stop = () => { playing = 0; $(".play").textContent = "Play day"; };
  k.on($(".play"), "click", () => {
    if (playing) return stop();
    if (+track.value >= 1439) track.value = 0;
    playing = 1; $(".play").textContent = "Pause";
  });
  k.on($(".live"), "click", () => { stop(); at = null; track.value = 1440; paint(); });
  let lastT = 0;
  k.frame((t) => {
    if (!playing || t - lastT < 50) return;
    const step = Math.min(200, t - lastT) / 1000; lastT = t;
    const v = +track.value + step * 36; // the whole day in 40 seconds
    track.value = v;
    seek(v);
    if (v >= 1440) stop();
  });

  // ---- camera move ----
  function look(target) {
    if (phone.matches) { svg.setAttribute("viewBox", "0 0 1760 900"); return; }
    let to = [0, 0, 1760, 1000];
    if (target && target !== "house") {
      const b = ROOMS[target]?.b || OUT[target];
      const w = Math.max(620, b[2] * 2.3), h = (w * 1000) / 1760;
      to = [b[0] + b[2] / 2 - w * 0.36, Math.min(1000 - h, b[1] + b[3] / 2 - h * 0.46), w, h];
    }
    const from = cam, t0 = performance.now();
    const go = (t) => {
      const p = k.calm ? 1 : Math.min(1, (t - t0) / 650), e = 1 - (1 - p) ** 3;
      cam = from.map((v, i) => v + (to[i] - v) * e);
      svg.setAttribute("viewBox", cam.join(" "));
      if (p < 1 && !k.signal.aborted) requestAnimationFrame(go);
    };
    requestAnimationFrame(go);
  }
  function open(id) {
    sel = id; sureId = null; camUrl = ""; panelKey = "";
    root.querySelectorAll(".room").forEach((g) => g.classList.toggle("sel", g.dataset.room === id));
    aside.hidden = !id;
    look(id); panel();
    if (id && phone.matches) aside.scrollIntoView({ behavior: k.calm ? "auto" : "smooth", block: "nearest" });
  }
  const pick = (e) => { const g = e.target.closest("[data-room]"); if (g) open(sel === g.dataset.room ? null : g.dataset.room); };
  k.on(svg, "click", pick);
  k.on($(".chips"), "click", pick);
  k.on(svg, "keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(e); } });
  k.on(root, "keydown", (e) => { if (e.key === "Escape" && sel) open(null); });

  // ---- room panel ----
  const name = (id) => (k.attr(id, "friendly_name") || id).replaceAll("_", " ");
  const sw = (id, label, note = "") => {
    const is = k.st(id) === "on";
    return `<div class="top"><b>${esc(label)}${note ? `<small>${esc(note)}</small>` : ""}</b>${sureId === id ? `<button class="sw sure" data-do="off" data-id="${esc(id)}">Turn off now</button>` : `<button class="sw" role="switch" aria-checked="${is}" aria-label="${esc(label)}" data-do="toggle" data-id="${esc(id)}"></button>`}</div>`;
  };
  const range = (id, what, v, label, color = "#e2761b") => `<input class="s" type="range" min="0" max="100" value="${Math.round(v)}" style="--p:${Math.round(v)}%;--f:${color}" data-do="${what}" data-id="${esc(id)}" aria-label="${esc(label)}">`;
  const spark = (id) => {
    const h = (hist[id] || []).map(([t, s]) => [t, +s]).filter(([, v]) => Number.isFinite(v));
    if (h.length < 3) return "";
    const v = h.map((p) => p[1]), lo = Math.min(...v), hi = Math.max(...v), s0 = Date.now() - k.DAY;
    const pts = h.map(([t, y]) => `${((Math.max(t, s0) - s0) / k.DAY * 320).toFixed(1)} ${(50 - ((y - lo) / (hi - lo || 1)) * 44).toFixed(1)}`);
    return `<svg class="spark" viewBox="0 0 320 56" preserveAspectRatio="none" aria-hidden="true"><path d="M${pts.join("L")}" fill="none" stroke="#e2761b" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><p>Last 24 hours: ${lo.toFixed(1)}° to ${hi.toFixed(1)}°</p>`;
  };
  function control(id) {
    const d = id.split(".")[0], s = k.st(id);
    if (d === "light") {
      const b = s === "on" ? ((k.attr(id, "brightness") ?? 255) / 255) * 100 : 0, modes = k.attr(id, "supported_color_modes") || [];
      return `<div class="ctl">${sw(id, "Lamp", s === "on" ? `${Math.round(b)}% bright` : "Off")}${modes.some((m) => m !== "onoff") ? range(id, "bright", b, "Brightness") : ""}${modes.includes("color_temp") ? `<div class="sws">${[["Candle", 2000, "#ffb469"], ["Warm", 2700, "#ffd3a1"], ["Plain", 4000, "#ffecd6"], ["Day", 6500, "#e4eeff"]].map(([n, t, c]) => `<button style="--c:${c}" data-do="kelvin" data-v="${t}" data-id="${esc(id)}">${n}</button>`).join("")}</div>` : ""}</div>`;
    }
    if (d === "media_player") {
      const v = (k.attr(id, "volume_level") ?? 0) * 100, g = (k.attr(id, "group_members") || []).length - 1;
      return `<div class="ctl"><div class="top"><b>${esc(s === "playing" ? k.attr(id, "media_title") || "Playing" : "Speaker is quiet")}<small>${esc(s === "playing" && k.attr(id, "media_artist") ? k.attr(id, "media_artist") : g > 0 ? `Grouped with ${g} other room${g > 1 ? "s" : ""}` : `Volume ${Math.round(v)}%`)}</small></b><button class="act" data-do="playpause" data-id="${esc(id)}">${s === "playing" ? "Pause" : "Play"}</button>${s === "playing" ? `<button class="act" data-do="next" data-id="${esc(id)}">Skip</button>` : ""}</div>${range(id, "volume", v, "Volume", "#3f6f9b")}</div>`;
    }
    if (d === "fan") return `<div class="ctl">${sw(id, name(id), s === "on" ? `${k.attr(id, "percentage") ?? 0}%` : "Off")}${range(id, "fan", k.attr(id, "percentage") ?? 0, "Fan speed", "#56765a")}</div>`;
    if (d === "climate") {
      const t = k.attr(id, "temperature");
      return `<div class="ctl"><div class="top"><b>Thermostat<small>${heating() ? "Furnace is burning now" : "Furnace is resting"}</small></b></div><div class="step"><button data-do="cooler" data-id="${esc(id)}" aria-label="One degree cooler">−</button><output>${deg(t) || "Off"}</output><button data-do="warmer" data-id="${esc(id)}" aria-label="One degree warmer">+</button><span>${deg(k.attr(id, "current_temperature"))} now</span></div></div>`;
    }
    const w = k.num(id.replace("switch.", "sensor.").replace(/_relay$/, "_watts"));
    return `<div class="ctl">${sw(id, id === xmas ? "Christmas lights" : d === "switch" && /relay$/.test(id) ? "Smart outlet" : name(id), w != null ? `${w.toFixed(1)} W` : "")}</div>`;
  }
  function panel() {
    if (!sel || dragging) return;
    let html = "";
    const camera = ids.find((id) => id.startsWith("camera.") && k.area(id) === sel);
    if (sel === "house") {
      const loose = ids.filter((id) => id.startsWith("switch.plug_") && !k.area(id) && !/led_follows/.test(id) && usable(id));
      const co2 = k.num("sensor.indoor_air_quality_carbon_dioxide");
      const groups = ids.filter((id) => id.startsWith("media_player.") && k.attr(id, "mass_player_type") === "group" && usable(id));
      html = `<h2>Whole house</h2><p>${co2 ? `Indoor CO₂ is ${co2} ppm. ` : ""}${allLamps.filter((id) => k.st(id) === "on").length} of ${allLamps.length} lamps are on.</p>` + (climate ? control(climate) : "") +
        (k.h.states[xmas] ? control(xmas) : "") + `<div class="ctl"><button class="act" data-do="dark">Turn off every lamp</button></div>` + groups.map((id) => control(id).replace(/<b>[^<]*/, `<b>${esc(name(id))}`)).join("") + loose.filter((id) => id !== xmas).map(control).join("");
    } else {
      const t = temp(sel), hu = humid(sel);
      html = `<h2>${esc(areaName(sel))}</h2>` + (at != null ? `<p>These controls are live. The picture shows ${k.time(at)}.</p>` : "") +
        (t ? `<div class="big">${k.num(t).toFixed(1)}°</div><p>${hu ? `${Math.round(k.num(hu))}% humidity` : ""}</p>${spark(t)}` : "") +
        (camera ? `<img class="cam" data-do="info" data-id="${esc(camera)}" alt="${esc(areaName(sel))} camera" ${camUrl ? `src="${camUrl}"` : ""}>` : "") +
        lamps(sel).filter(usable).map(control).join("") + inArea(sel).filter((id) => id.startsWith("fan.") && usable(id)).map(control).join("") + players(sel).map(control).join("") + outlets(sel).map(control).join("");
      if (sel === "kitchen" && k.st("sensor.aiden_last_brew_time")) html += `<div class="ctl"><div class="top"><b>Coffee<small>Last brewed ${k.weekday(Date.parse(k.st("sensor.aiden_last_brew_time")))} at ${k.time(Date.parse(k.st("sensor.aiden_last_brew_time")))}</small></b></div></div>`;
      if (sel === "basement" && printer) html += `<div class="ctl"><div class="top"><b>3D printer<small>${esc(k.st(printing) || "No status")}, ${Math.round(k.num(printer) ?? 0)}%</small></b><button class="act" data-do="info" data-id="${esc(printer)}">Details</button></div></div>`;
      if (!/ctl|big|cam/.test(html)) html += "<p>No working devices are assigned to this room yet. Give a device this area in Settings to see it here.</p>";
    }
    html += `<button class="x" data-do="close" aria-label="Close">✕</button>`;
    if (html === panelKey) return;
    panelKey = html;
    const f = root.getRootNode().activeElement?.dataset, y = aside.scrollTop;
    aside.innerHTML = html;
    aside.scrollTop = y;
    if (f?.do) aside.querySelector(`[data-do="${f.do}"][data-id="${CSS_ESC(f.id || "")}"]`)?.focus({ preventScroll: true });
    if (camera && !camUrl) {
      const want = sel;
      camUrl = "data:,";
      k.blob(`/api/camera_proxy/${camera}`).then((u) => { if (sel === want) { camUrl = u; const i = aside.querySelector(".cam"); if (i) i.src = u; panelKey = ""; } }).catch(() => {});
    }
  }
  const CSS_ESC = (s) => (window.CSS?.escape ? s.replace(/["\\]/g, "\\$&") : s);
  const send = (domain, service, data) => k.call(domain, service, data).catch((e) => { const p = document.createElement("p"); p.textContent = `Home Assistant refused: ${e.message}`; aside.append(p); });
  k.on(aside, "click", (e) => {
    const b = e.target.closest("[data-do]");
    if (!b || b.tagName === "INPUT") return;
    const id = b.dataset.id, entity_id = id;
    const was = sureId;
    sureId = null;
    const act = {
      close: () => open(null),
      info: () => k.info(id),
      toggle: () => {
        // An outlet can feed anything, so turning one off takes a second press.
        if (/^switch\.plug/.test(id) && k.st(id) === "on" && was !== id) { sureId = id; return; }
        send(id.split(".")[0], k.st(id) === "on" ? "turn_off" : "turn_on", { entity_id });
      },
      off: () => send("switch", "turn_off", { entity_id }),
      dark: () => send("light", "turn_off", { entity_id: allLamps.filter((x) => k.st(x) === "on") }),
      kelvin: () => send("light", "turn_on", { entity_id, color_temp_kelvin: +b.dataset.v }),
      playpause: () => send("media_player", "media_play_pause", { entity_id }),
      next: () => send("media_player", "media_next_track", { entity_id }),
      cooler: () => send("climate", "set_temperature", { entity_id, temperature: k.attr(id, "temperature") - 1 }),
      warmer: () => send("climate", "set_temperature", { entity_id, temperature: k.attr(id, "temperature") + 1 }),
    }[b.dataset.do];
    act?.(); panelKey = ""; panel();
  });
  k.on(aside, "pointerdown", (e) => { if (e.target.type === "range") dragging = true; });
  k.on(aside, "input", (e) => e.target.style.setProperty("--p", e.target.value + "%"));
  k.on(aside, "change", (e) => {
    const { do: what, id } = e.target.dataset, v = +e.target.value;
    setTimeout(() => (dragging = false), 900);
    if (what === "bright") v ? send("light", "turn_on", { entity_id: id, brightness_pct: v }) : send("light", "turn_off", { entity_id: id });
    if (what === "volume") send("media_player", "volume_set", { entity_id: id, volume_level: v / 100 });
    if (what === "fan") send("fan", "set_percentage", { entity_id: id, percentage: v });
  });
  k.on(window, "pointerup", () => setTimeout(() => (dragging = false), 900));

  k.resize($(".time"), drawTrack);
  k.font("Atlas Gabarito").then(drawTrack);
  if (phone.matches) requestAnimationFrame(() => { look(null); const v = $(".view"); v.scrollLeft = (v.scrollWidth - v.clientWidth) * 0.42; });
  k.on(phone, "change", () => { cam = [0, 0, 1760, 1000]; look(sel); });
  load().catch((e) => console.warn("atlas history", e));
  k.every(3e5, () => at == null && load().catch(() => {}));
  k.every(1e4, () => { if (sel && at == null) camUrl = ""; if (at == null) paint(); });
  return { update: () => at == null && paint() };
}
