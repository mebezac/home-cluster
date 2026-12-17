// Shadow DOM keeps the five palettes local. No service calls or third-party assets.
const editions = {
  today: ["Daylight", "#ffc68b", "#34223d", "#bf5555", "weather-sunset"],
  brew: ["Brew Book", "#ffd79d", "#40231e", "#ab5125", "coffee-outline"],
  wild: ["Field Notes", "#d7ef99", "#103833", "#377757", "paw-outline"],
  air: ["Atmosphere", "#9ce9ff", "#122b54", "#3279ae", "weather-windy"],
  care: ["Housekeeping", "#e0caff", "#2b2452", "#6653ac", "pulse"],
};
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll('"', "&quot;");
const icon = (name) => `<ha-icon icon="mdi:${name}"></ha-icon>`;
const fmt = (n) => (n == null ? "—" : Number(n.toFixed(2)).toLocaleString());
function art(key, night) {
  const lines = Array.from(
    { length: 15 },
    (_, i) =>
      `<path transform="translate(0 ${i * 9})" d="M-20 110 Q90 0 205 95 T450 30"/>`,
  ).join("");
  const scenes = {
    today: `<circle cx="242" cy="89" r="56" fill="var(--a)"/>${night ? '<circle cx="220" cy="72" r="52" fill="var(--b)"/>' : ""}
 <path d="M0 200 Q105 30 239 134 T465 60V265H0" fill="var(--c)"/>
 <path d="M0 160 Q99 235 255 139 T460 160V260H0" fill="var(--b)"/>
 <path d="M108 179v-61l48-41 48 41v61z" fill="var(--a)"/><path d="M90 128l66-58 65 58M160 178v-36" stroke="var(--b)" stroke-width="13"/>`,
    brew: `<g stroke="var(--a)" stroke-width="4" fill="none"><path d="M130 105h182v19q0 71-91 71t-91-71z" fill="var(--c)"/><path d="M312 114q85-10 0 50M100 196h250M190 89c-34-30 30-30 0-64M220 89c-34-30 30-30 0-78M250 89c-34-30 30-30 0-64"/></g>`,
    wild: `<circle cx="245" cy="111" r="94" fill="var(--a)"/><path fill="var(--b)" d="M130 235l35-160 52 42q23-6 45 0l49-42 28 160"/><path stroke="var(--a)" stroke-width="6" d="M197 151l18 6m45 0 18-6"/><path fill="var(--c)" d="M0 240Q67 86 158 240Q404 116 440 140v100"/>`,
    air: `<circle cx="250" cy="99" r="70" fill="var(--a)"/><g stroke="var(--c)" stroke-width="4" fill="none">${lines}</g>`,
    care: `<g stroke="var(--a)" fill="none">${[30, 56, 82, 108].map((r) => `<circle cx="227" cy="119" r="${r}"/>`).join("")}<path stroke-width="6" d="M40 119h130l30-56 40 113 28-57h142"/></g>`,
  };
  return `<svg aria-hidden="true" viewBox="0 0 410 230">${scenes[key]}</svg>`;
}
const css = `
:host{display:block;background:var(--b);color:#fff;font:16px/1.45 system-ui,sans-serif;min-height:100vh}
*{box-sizing:border-box}
main{background:var(--b);min-height:100vh;max-width:1220px;margin:auto;padding:24px clamp(14px,3vw,44px) 80px}
nav,.row,header,.tabs{display:flex;align-items:center;gap:12px}
nav{justify-content:space-between;flex-wrap:wrap;margin-bottom:22px}
a,button{font:inherit;color:inherit;cursor:pointer;text-decoration:none;background:none;border:0;padding:0;text-align:left}
a,.tabs button{border-radius:24px;padding:8px 12px;font-size:14px;font-weight:600}
.active{background:var(--a)!important;color:var(--b)}
a:hover,button:hover{background:#ffffff18}
header{position:relative;isolation:isolate;overflow:hidden;border-radius:26px;background:linear-gradient(115deg,var(--c),var(--b) 79%);border:1px solid #ffffff28;min-height:232px;padding:30px}
header div{width:65%}
svg{position:absolute;right:0;bottom:0;height:100%;max-width:44%;z-index:-1}
h1,h2,p{margin:0}
h1{font:normal clamp(38px,5vw,74px)/1.05 Georgia,serif;letter-spacing:-.04em;margin:12px 0}
h2{font-size:19px;font-weight:550;margin:28px 0 12px}
small{display:block;letter-spacing:.14em;text-transform:uppercase;font-weight:700;font-size:11px;color:var(--a)}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,232px),1fr));gap:12px}
.panel,.metric,.photo{min-width:0;background:#ffffff0d;border:1px solid #ffffff22;border-radius:18px;overflow:hidden}
.metric{padding:20px;overflow-wrap:anywhere}
strong{display:block;font-size:clamp(23px,3vw,36px);font-weight:550;letter-spacing:-.035em;margin:8px 0}
em{font-style:normal;opacity:.8;font-size:14px}
.row{width:100%;padding:15px 18px;border-bottom:1px solid #ffffff14}
.row span{flex:1;min-width:0;overflow-wrap:anywhere}
b,ha-icon{color:var(--a)}
b{text-align:right;font-weight:600;max-width:52%;overflow-wrap:anywhere}
.track{display:block;height:5px;border-radius:5px;background:#ffffff24;overflow:hidden;margin-top:8px}
i{display:block;height:100%;background:var(--a)}
.tabs{margin:18px 0;flex-wrap:wrap}
.photo img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block}
@media(max-width:680px){
nav{gap:2px}nav a{text-align:center;padding:8px;flex:1}nav span{display:none}
header{padding:21px;align-items:start;min-height:210px}header div{width:100%}header p{width:63%;font-size:14px}
svg{height:auto;max-width:44%;right:0}
.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}.metric{padding:14px}small{letter-spacing:.08em}
.row{font-size:14px;padding:14px 12px;gap:8px}.photo .row{display:block}.photo b{display:block;text-align:left;max-width:100%}
}
`;
class HouseFolio extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this.filter = "dog";
    this.shadowRoot.addEventListener("click", (event) => {
      const btn = event.target.closest("button");
      if (!btn) return;
      if (btn.dataset.filter) {
        this.filter = btn.dataset.filter;
        this.draw();
        this.shadowRoot
          .querySelector(".tabs .active")
          .focus({ preventScroll: true });
        return;
      }
      if (btn.dataset.id)
        this.dispatchEvent(
          new CustomEvent("hass-more-info", {
            detail: { entityId: btn.dataset.id },
            bubbles: true,
            composed: true,
          }),
        );
    });
  }
  setConfig(config) {
    this.key = config.edition;
    this.style.setProperty("--b", editions[this.key][2]);
    this.draw();
  }
  set hass(hass) {
    this.h = hass;
    this.draw();
  }
  draw() {
    if (!this.h || !this.key) return;
    const key = this.key,
      states = this.h.states;
    const val = (id) =>
      ["unknown", "unavailable", undefined].includes(states[id]?.state)
        ? null
        : states[id].state;
    const attr = (id, k) => states[id]?.attributes[k];
    const num = (id) =>
      val(id) != null && Number.isFinite(+val(id)) ? +val(id) : null;
    const unit = (id) => attr(id, "unit_of_measurement") || "";
    const display = (id) =>
      num(id) != null ? fmt(num(id)) + " " + unit(id) : (val(id) ?? "—");
    const when = (t) =>
      isNaN(Date.parse(t))
        ? "—"
        : new Date(t).toLocaleString(undefined, {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
            timeZone: this.h.config.time_zone,
          });
    const metric = (id, label, value, hint) =>
      `<button class="metric" data-id="${esc(id)}"><small>${esc(label)}</small><strong>${esc(value)}</strong><em>${esc(hint)}</em></button>`;
    const row = (
      id,
      label,
      value = display(id),
      symbol = "chevron-right",
      percent = null,
    ) =>
      `<button class="row" data-id="${esc(id)}">${icon(symbol)}<span>${esc(label)}${percent == null ? "" : `<span class="track"><i style="width:${Math.min(100, Math.max(0, percent))}%"></i></span>`}</span><b>${esc(value)}</b></button>`;
    const group = (title, body, layout = "panel") =>
      `<h2>${esc(title)}</h2><div class="${layout}">${body}</div>`;
    const indoor = "sensor.indoor_air_quality_",
      outdoor = "sensor.back_yard_outdoor_air_quality_",
      coffee = "sensor.aiden_",
      climate = "climate.z_wave_thermostat",
      leak = "binary_sensor.water_leak_xs_sensor_water_leak_detected";
    const batteries = Object.keys(states)
      .filter(
        (id) =>
          id.startsWith("sensor.") &&
          attr(id, "device_class") === "battery" &&
          unit(id) === "%",
      )
      .sort((a, b) => (num(a) ?? 101) - (num(b) ?? 101));
    const night = val("sun.sun") === "below_horizon";
    const [name, a, b, c] = editions[key];
    let headline, caption, body;
    if (key === "today") {
      const sun = "sensor.sun_next_" + (night ? "rising" : "setting");
      headline = night ? "After sunset" : "In the daylight";
      caption = `${night ? "Sunrise" : "Sunset"} · ${when(val(sun))}  /  ${display(outdoor + "temperature")} outside`;
      const low = batteries.filter((id) => num(id) != null && num(id) <= 20);
      body = group(
        "At a glance",
        metric(
          climate,
          "Inside",
          display("sensor.z_wave_thermostat_air_temperature"),
          `${attr(climate, "hvac_action") ?? "—"} · target ${attr(climate, "temperature") ?? "—"}°`,
        ) +
          metric(
            indoor + "carbon_dioxide",
            "CO₂",
            display(indoor + "carbon_dioxide"),
            display(indoor + "humidity") + " humidity",
          ) +
          metric(
            coffee + "brew_phase",
            "Coffee",
            display(coffee + "brew_phase"),
            "Last cup · " + when(val(coffee + "last_brew_time")),
          ) +
          metric(
            leak,
            "Leak sensor",
            { off: "Dry", on: "Leak detected" }[val(leak)] ?? "No reading",
            low.length + " batteries at 20% or less",
          ),
        "grid",
      );
      body += group(
        "Room controls",
        row(climate, "Thermostat", display(climate), "thermostat") +
          ["bedroom", "garage"]
            .map((room, i) =>
              row(
                i ? "light.bulb_cf_garage" : "light.bulb_zigbee_bedroom",
                i ? "Garage" : "Bedroom",
                undefined,
                "lightbulb-outline",
              ),
            )
            .join(""),
      );
      body += group(
        "On the speakers",
        ["kitchen", "living_room", "dining_room", "spare_oom"]
          .map((room) => {
            const id = "media_player." + room;
            return row(
              id,
              attr(id, "friendly_name") ?? room,
              val(id) === "playing"
                ? attr(id, "media_title") || "Playing"
                : display(id),
              "speaker",
            );
          })
          .join(""),
      );
    }
    if (key === "brew") {
      const profile = coffee + "current_profile",
        ratio = attr(profile, "ratio"),
        vol = coffee + "last_brew_volume",
        duration = num(coffee + "last_brew_duration"),
        avg = num(coffee + "average_water_per_brew");
      const delta =
        avg && num(vol) != null ? Math.round(100 * (num(vol) / avg - 1)) : null;
      headline = `${display(coffee + "total_brews").trim()} brews`;
      caption = `${display(coffee + "brew_phase")} · ${display(coffee + "basket")}  /  ${display(profile)}`;
      body = group(
        "Last brew  ·  " + when(val(coffee + "last_brew_time")),
        metric(
          vol,
          "Water",
          display(vol),
          delta == null
            ? "No average"
            : `${delta > 0 ? "+" : ""}${delta}% vs average`,
        ) +
          metric(
            coffee + "last_brew_duration",
            "Elapsed",
            duration == null
              ? "—"
              : `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, "0")}`,
            "Minutes / seconds",
          ) +
          metric(
            profile,
            "Current ratio",
            ratio ? `1 : ${ratio}` : "—",
            `Bloom · ${attr(profile, "bloom_duration_seconds") ?? "—"} s`,
          ) +
          metric(
            coffee + "water_used_this_month",
            "This month",
            display(coffee + "water_used_this_month"),
            `${attr(coffee + "water_used_this_month", "brews_this_month") ?? "—"} brews`,
          ),
        "grid",
      );
      body += group(
        "Dose guide  ·  current profile",
        [250, 350, 450, 600]
          .map((ml) =>
            row(
              profile,
              ml + " ml water",
              ratio > 0 ? `${(ml / ratio).toFixed(1)} g coffee` : "No ratio",
              "scale",
            ),
          )
          .join(""),
      );
      body += group(
        "At the brewer",
        row(
          coffee + "next_scheduled_brew",
          "Next brew",
          when(val(coffee + "next_scheduled_brew")),
          "clock-outline",
        ) +
          ["carafe", "missing_water", "brew_error", "cloud_connection"]
            .map((x) =>
              row(
                "binary_sensor.aiden_" + x,
                x.replaceAll("_", " "),
                undefined,
                "coffee-outline",
              ),
            )
            .join("") +
          row(
            coffee + "total_water_volume",
            "Lifetime water",
            undefined,
            "water-outline",
          ),
      );
    }
    if (key === "wild") {
      const sites = ["front_porch", "side_porch", "garage", "fish_cam"];
      const kind = this.filter;
      const sightings = sites
        .map((site) => "image." + site + "_" + kind)
        .sort((a, b) => (Date.parse(val(b)) || 0) - (Date.parse(val(a)) || 0));
      headline = "Camera journal";
      caption =
        "Latest saved detection per camera · select a picture for a closer look.";
      body = `<div class="tabs">${["dog", "cat", "person"].map((x) => `<button class="${x === kind ? "active" : ""}" data-filter="${x}">${icon(x === "person" ? "account" : x)} ${x}</button>`).join("")}</div><div class="grid">${sightings
        .map((id) => {
          const site = id.slice(6, -kind.length - 1);
          const src = attr(id, "entity_picture");
          return `<button class="photo" data-id="${id}">${src && val(id) ? `<img src="${esc(src)}" alt="${site} ${kind}">` : "<div class='row'>No snapshot</div>"}<div class="row"><span>${site.replaceAll("_", " ")}</span><b>${when(val(id))}</b></div></button>`;
        })
        .join("")}</div>`;
      const pets = Object.keys(states).filter((id) =>
        /^sensor\.frigate_(?!other_).+_last_camera$/.test(id),
      );
      if (pets.length)
        body += group(
          "Last recognized",
          pets
            .map((id) =>
              row(
                id,
                id.slice(15, -12).replaceAll("_", " "),
                display(id),
                "paw",
              ),
            )
            .join(""),
        );
      body += group(
        "Open camera  ·  " + kind + " count now",
        sites
          .map((site) =>
            row(
              "camera." + site,
              site.replaceAll("_", " "),
              display("sensor." + site + "_" + kind + "_count"),
              "video-outline",
            ),
          )
          .join(""),
      );
    }
    if (key === "air") {
      const pm = "pm2_5",
        co = "carbon_dioxide",
        inside = num(indoor + pm),
        outside = num(outdoor + pm);
      headline =
        inside == null || outside == null
          ? "Awaiting particles"
          : inside === outside
            ? "Equal PM₂.₅"
            : inside < outside
              ? "Less PM₂.₅ inside"
              : "Less PM₂.₅ outside";
      caption =
        inside == null || outside == null
          ? "Both monitors are needed to compare."
          : `${fmt(Math.abs(outside - inside))} ${unit(indoor + pm)} difference · indoor and backyard monitors`;
      body = group(
        "The air gap",
        [indoor, outdoor]
          .map(
            (prefix, i) =>
              metric(
                prefix + pm,
                i ? "Yard · PM₂.₅" : "Home · PM₂.₅",
                display(prefix + pm),
                display(prefix + "temperature") +
                  " / " +
                  display(prefix + "humidity"),
              ) +
              metric(
                prefix + co,
                i ? "Yard · CO₂" : "Home · CO₂",
                display(prefix + co),
                "Tap for history",
              ),
          )
          .join(""),
        "grid",
      );
      for (const [sensor, label] of [
        [pm, "PM₂.₅"],
        [co, "Carbon dioxide"],
        ["pm10", "PM₁₀"],
        ["voc_index", "VOC index"],
        ["nox_index", "NOₓ index"],
      ]) {
        const max = Math.max(num(indoor + sensor), num(outdoor + sensor), 0.01);
        body += group(
          label + "  ·  relative readings",
          [indoor, outdoor]
            .map((prefix, i) => {
              const id = prefix + sensor;
              return row(
                id,
                i ? "Outside" : "Inside",
                display(id),
                i ? "tree-outline" : "home-outline",
                num(id) == null ? null : (100 * num(id)) / max,
              );
            })
            .join(""),
        );
      }
    }
    if (key === "care") {
      const active = "sensor.bermuda_global_active_proxy_count",
        total = "sensor.bermuda_global_total_proxy_count",
        visible = "sensor.bermuda_global_visible_device_count";
      const low = batteries.filter((id) => num(id) != null && num(id) <= 20);
      headline = `${low.length} low batter${low.length === 1 ? "y" : "ies"}`;
      caption =
        "At or below 20% · " +
        batteries.length +
        " battery sensors tracked. Missing readings sort last.";
      body = group(
        "Radio desk",
        metric(
          active,
          "Bluetooth proxies",
          `${display(active)} / ${display(total)}`,
          "Active / configured",
        ) +
          metric(
            visible,
            "In range",
            display(visible),
            "Visible Bluetooth devices",
          ) +
          metric(
            "binary_sensor.zigbee2mqtt_bridge_connection_state",
            "Zigbee bridge",
            display("binary_sensor.zigbee2mqtt_bridge_connection_state"),
            "Connection state",
          ) +
          metric(
            "sensor.800_series_long_range_usb_controller_status",
            "Z-Wave",
            display("sensor.800_series_long_range_usb_controller_status"),
            "USB controller",
          ),
        "grid",
      );
      body += group(
        "Battery queue",
        batteries
          .map((id) =>
            row(
              id,
              attr(id, "friendly_name") ?? id,
              display(id),
              low.includes(id) ? "battery-alert" : "battery-outline",
              num(id),
            ),
          )
          .join(""),
      );
      const plugs = Object.keys(states)
        .filter((id) => /^sensor\.plug_sb_\d+_wi_fi_signal$/.test(id))
        .sort((a, b) => num(a) - num(b));
      if (plugs.length)
        body += group(
          "Plug Wi-Fi  ·  weakest first",
          plugs
            .map((id) =>
              row(id, attr(id, "friendly_name") ?? id, display(id), "wifi"),
            )
            .join(""),
        );
    }
    const html = `<style>${css}</style><main style="--a:${a};--b:${b};--c:${c}"><nav>${Object.entries(
      editions,
    )
      .map(
        ([id, [label, , , , symbol]]) =>
          `<a class="${id === key ? "active" : ""}" aria-label="${label}" href="/house-${id}/home">${icon(symbol)} <span>${label}</span></a>`,
      )
      .join(
        "",
      )}</nav><header><div><small>${name} / 0${Object.keys(editions).indexOf(key) + 1}</small><h1>${esc(headline)}</h1><p>${esc(caption)}</p></div>${art(key, night)}</header>${body}</main>`;
    if (html !== this.previous) {
      const focus = this.shadowRoot.activeElement?.dataset.id;
      this.shadowRoot.innerHTML = html;
      this.previous = html;
      if (focus)
        this.shadowRoot
          .querySelector(`[data-id="${CSS.escape(focus)}"]`)
          ?.focus({ preventScroll: true });
    }
  }
}
customElements.define("house-folio", HouseFolio);
