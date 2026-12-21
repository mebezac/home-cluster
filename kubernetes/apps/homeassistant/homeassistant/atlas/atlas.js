// Loader and shared kit for the atlas dashboards. Each page is its own module, fetched only
// when its dashboard opens. The ?v= of this file is passed on: bump it in configuration.yaml
// after any change, because Home Assistant lets browsers cache /local for a month.
const V = new URL(import.meta.url).search;
const BASE = new URL(".", import.meta.url).href;
const TYPE = new URL("../atlas-fonts/", import.meta.url).href; // its own ConfigMap: one map cannot hold both

const FONTS = {
  "Atlas Gabarito": ["gabarito.woff2", "400 800"],
  "Atlas Familjen": ["familjen.woff2", "400 700"],
  "Atlas Young": ["youngserif.woff2", "400"],
  "Atlas Fell": ["fell.woff2", "400"],
  "Atlas Fell Italic": ["fell-italic.woff2", "400"],
  "Atlas Shrikhand": ["shrikhand.woff2", "400"],
  "Atlas Shoulders": ["bigshoulders.woff2", "500 900"],
};
const loaded = new Map();
const font = (name) => {
  if (!loaded.has(name)) {
    const [file, weight] = FONTS[name];
    const face = new FontFace(name, `url(${TYPE}${file}${V})`, { weight, display: "swap" });
    document.fonts.add(face);
    loaded.set(name, face.load().catch(() => {}));
  }
  return loaded.get(name);
};

export const esc = (x) =>
  String(x ?? "").replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const DAY = 864e5;
const BAD = new Set(["unknown", "unavailable", "", undefined, null]);

// Low-precision solar position (NOAA), good to about half a degree.
function solar(date, lat, lon) {
  const r = Math.PI / 180;
  const d = date / DAY - 10957.5;
  const g = r * (357.529 + 0.98560028 * d);
  const q = 280.459 + 0.98564736 * d;
  const L = r * (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g));
  const e = r * 23.439;
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L));
  const dec = Math.asin(Math.sin(e) * Math.sin(L));
  const gmst = (18.697374558 + 24.06570982441908 * d) % 24;
  const ha = r * (gmst * 15 + lon) - ra;
  const alt = Math.asin(
    Math.sin(r * lat) * Math.sin(dec) + Math.cos(r * lat) * Math.cos(dec) * Math.cos(ha),
  );
  const az = Math.atan2(-Math.sin(ha), Math.tan(dec) * Math.cos(r * lat) - Math.sin(r * lat) * Math.cos(ha));
  return { alt: alt / r, az: (az / r + 360) % 360 };
}

class AtlasCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }
  setConfig(config) {
    if (!/^[a-z]+$/.test(config.page || "")) throw new Error("atlas-card needs a page");
    this.page = config.page;
  }
  getCardSize() {
    return 14;
  }
  set hass(h) {
    this._h = h;
    if (!this.view || this.queued) return;
    this.queued = setTimeout(() => {
      this.queued = 0;
      this.view?.update?.();
    }, 400);
  }
  async connectedCallback() {
    const run = (this.run = {});
    const abort = (this.abort = new AbortController());
    const kit = this.kit(abort.signal);
    this.shadowRoot.innerHTML = `<style>:host{display:block;min-height:calc(100vh - var(--header-height,56px))}</style>`;
    const root = document.createElement("div");
    this.shadowRoot.append(root);
    try {
      const mod = await import(`${BASE}${this.page}.js${V}`);
      while (!this._h && this.run === run) await new Promise((r) => setTimeout(r, 50));
      if (this.run !== run) return;
      this.view = mod.mount(root, kit);
      this.view?.update?.();
    } catch (err) {
      console.error("atlas", err);
      root.textContent = `This dashboard did not load: ${err.message}. Reload the page to try again.`;
    }
  }
  disconnectedCallback() {
    this.run = null;
    clearTimeout(this.queued);
    this.queued = 0;
    this.abort?.abort();
    this.view = null;
  }
  kit(signal) {
    const self = this;
    const zone = () => self._h.config.time_zone;
    const dtf = new Map();
    const fmt = (t, o) => {
      const k = JSON.stringify(o);
      if (!dtf.has(k)) dtf.set(k, new Intl.DateTimeFormat("en-US", { timeZone: zone(), ...o }));
      return dtf.get(k).format(t);
    };
    const kit = {
      signal,
      esc,
      font,
      DAY,
      get h() {
        return self._h;
      },
      calm: matchMedia("(prefers-reduced-motion: reduce)").matches,
      st: (id) => (BAD.has(self._h.states[id]?.state) ? null : self._h.states[id].state),
      attr: (id, k) => self._h.states[id]?.attributes?.[k],
      num(id) {
        const v = kit.st(id);
        return v != null && Number.isFinite(+v) ? +v : null;
      },
      area(id) {
        const e = self._h.entities?.[id];
        return e?.area_id || self._h.devices?.[e?.device_id]?.area_id || null;
      },
      ws: (msg) => self._h.callWS(msg),
      call: (domain, service, data) => self._h.callService(domain, service, data),
      info: (entityId) =>
        self.dispatchEvent(
          new CustomEvent("hass-more-info", { detail: { entityId }, bubbles: true, composed: true }),
        ),
      async blob(path) {
        const r = await self._h.fetchWithAuth(path);
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const url = URL.createObjectURL(await r.blob());
        signal.addEventListener("abort", () => URL.revokeObjectURL(url));
        return url;
      },
      on: (el, type, fn, opt = {}) => el.addEventListener(type, fn, { signal, ...opt }),
      every(ms, fn) {
        const t = setInterval(() => document.hidden || fn(), ms);
        signal.addEventListener("abort", () => clearInterval(t));
      },
      frame(fn) {
        let id;
        const loop = (t) => {
          id = requestAnimationFrame(loop);
          fn(t);
        };
        id = requestAnimationFrame(loop);
        signal.addEventListener("abort", () => cancelAnimationFrame(id));
      },
      resize(el, fn) {
        const o = new ResizeObserver(() => fn(el.clientWidth, el.clientHeight));
        o.observe(el);
        signal.addEventListener("abort", () => o.disconnect());
      },
      // Sizes a canvas to its CSS box and returns a context in CSS pixels.
      canvas(c, w, h, reads = false) {
        const d = Math.min(2, devicePixelRatio || 1);
        c.width = Math.round(w * d);
        c.height = Math.round(h * d);
        const x = c.getContext("2d", { willReadFrequently: reads });
        x.setTransform(d, 0, 0, d, 0, 0);
        return x;
      },
      history: (ids, start, end = Date.now(), attrs = false) =>
        self._h.callWS({
          type: "history/history_during_period",
          start_time: new Date(start).toISOString(),
          end_time: new Date(end).toISOString(),
          entity_ids: ids,
          minimal_response: !attrs,
          no_attributes: !attrs,
          significant_changes_only: false,
        }),
      stats: async (ids, start, period, types = ["mean"]) =>
        ids.length === 0 ? {} : self._h.callWS({
          type: "recorder/statistics_during_period",
          start_time: new Date(start).toISOString(),
          period,
          statistic_ids: ids,
          types,
        }),
      fmt,
      time: (t) => fmt(t, { hour: "numeric", minute: "2-digit" }),
      date: (t) => fmt(t, { month: "short", day: "numeric" }),
      weekday: (t) => fmt(t, { weekday: "long" }),
      // Local calendar key and fractional hour.
      local(t) {
        const p = fmt(t, {
          year: "numeric", month: "2-digit", day: "2-digit",
          hour: "2-digit", minute: "2-digit", hourCycle: "h23",
        }).match(/\d+/g);
        return { key: `${p[2]}-${p[0]}-${p[1]}`, month: `${p[2]}-${p[0]}`, day: +p[1], hour: +p[3], frac: +p[3] + p[4] / 60 };
      },
      // Home Assistant's own coordinates, unless they cannot belong to its time zone
      // (a fresh install sits in Amsterdam). Then use the middle of the time zone.
      place() {
        const { latitude, longitude } = self._h.config;
        const parts = new Intl.DateTimeFormat("en-US", { timeZone: zone(), timeZoneName: "longOffset" })
          .formatToParts(Date.UTC(new Date().getUTCFullYear(), 0, 1))
          .find((p) => p.type === "timeZoneName").value.match(/([+-]\d+):?(\d+)?/);
        const lon = parts ? 15 * (+parts[1] + Math.sign(+parts[1]) * (+(parts[2] || 0) / 60)) : 0;
        const off = Math.abs(((longitude - lon + 540) % 360) - 180);
        return off > 40 ? { lat: 40, lon, guess: true } : { lat: latitude, lon: longitude, guess: false };
      },
      sun(t) {
        const p = kit.place();
        return { ...solar(t, p.lat, p.lon), guess: p.guess };
      },
      // 0 new, 0.5 full.
      moon: (t) => (((t / DAY - 10962.76) / 29.530588853) % 1 + 1) % 1,
    };
    return kit;
  }
}
if (!customElements.get("atlas-card")) customElements.define("atlas-card", AtlasCard);
