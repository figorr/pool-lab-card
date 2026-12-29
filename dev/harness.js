/* Dev preview harness: mocks the pieces of Home Assistant that the card uses. */

const params = new URLSearchParams(location.search);
const scenario = params.get("scenario") || "mixto";
const theme = params.get("theme") || "light";
const lang = params.get("lang") || "es";
document.body.className = `theme-${theme}`;

if (params.get("w")) {
  document.documentElement.style.setProperty("--preview-width", `${params.get("w")}px`);
}

// --- ha-icon stub (MDI SVG paths from dev/icons.json) ----------------------

const MDI = await (await fetch("./icons.json")).json();

class MockHaIcon extends HTMLElement {
  static get observedAttributes() {
    return ["icon"];
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }

  connectedCallback() {
    this._render();
  }

  attributeChangedCallback() {
    if (this.isConnected) this._render();
  }

  _render() {
    const icon = this.getAttribute("icon") || "";
    const name = icon.startsWith("mdi:") ? icon.slice(4) : icon;
    const path = MDI[name];
    const style =
      "<style>:host{display:inline-flex;flex:none;align-items:center;justify-content:center;width:var(--mdc-icon-size,24px);height:var(--mdc-icon-size,24px)}svg{display:block;width:100%;height:100%;fill:currentColor}</style>";
    this.shadowRoot.innerHTML = path
      ? `${style}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"></path></svg>`
      : style;
  }
}
customElements.define("ha-icon", MockHaIcon);

// --- ha-form stub (just enough to sanity check the visual editor) ----------

class MockHaForm extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._schema = [];
    this._data = {};
    this._hass = null;
  }

  get hass() {
    return this._hass;
  }

  set hass(v) {
    this._hass = v;
  }

  get schema() {
    return this._schema;
  }

  set schema(v) {
    this._schema = v || [];
    this._render();
  }

  get data() {
    return this._data;
  }

  set data(v) {
    const next = { ...(v || {}) };
    if (JSON.stringify(next) === JSON.stringify(this._data)) return;
    this._data = next;
    this._render();
  }

  _safe(text) {
    return String(text ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  _field(item) {
    const name = item.name;
    const value = this._data[name];
    const sel = item.selector || {};
    const label = this.computeLabel ? this.computeLabel(item) : name;
    const helper = this.computeHelper ? this.computeHelper(item) : "";
    const helperHtml = helper ? `<small>${this._safe(helper)}</small>` : "";

    if (sel.boolean !== undefined) {
      return `<label class="row check"><input type="checkbox" data-name="${this._safe(name)}" ${value ? "checked" : ""}><span>${this._safe(label)}</span></label>`;
    }
    if (sel.select) {
      const options = (sel.select.options || [])
        .map(
          (o) =>
            `<option value="${this._safe(o.value)}" ${String(o.value) === String(value) ? "selected" : ""}>${this._safe(o.label)}</option>`
        )
        .join("");
      return `<label class="row"><span class="lbl">${this._safe(label)}</span><select data-name="${this._safe(name)}">${options}</select></label>`;
    }
    const placeholder = sel.entity ? "—" : "";
    return `<label class="row"><span class="lbl">${this._safe(label)}</span><input type="text" data-name="${this._safe(name)}" value="${this._safe(value)}" placeholder="${placeholder}">${helperHtml}</label>`;
  }

  _render() {
    const style = `<style>
      :host{display:block;color:var(--primary-text-color, #212121)}
      .group{margin-top:10px;border:1px solid var(--divider-color, rgba(0,0,0,.08));border-radius:10px;padding:0 12px}
      summary{cursor:pointer;padding:11px 0;font-size:13px;font-weight:600;color:var(--primary-text-color, #212121)}
      .row{display:flex;flex-direction:column;gap:4px;margin:8px 0;font-size:12px;color:var(--secondary-text-color, #727272)}
      .row.check{flex-direction:row;align-items:center;gap:8px;color:var(--primary-text-color, #212121);font-size:13px}
      input[type=text],select{height:36px;border:1px solid var(--divider-color, rgba(0,0,0,.12));border-radius:8px;background:var(--card-background-color, #fff);color:var(--primary-text-color, #212121);padding:0 10px;font:inherit;font-size:13px}
      small{font-size:11px;line-height:1.4}
      .check input{width:16px;height:16px}
    </style>`;
    const body = this._schema
      .map((item) => {
        if (item.type === "expandable") {
          return `<details class="group" ${item.expanded ? "open" : ""}><summary>${this._safe(item.title || "")}</summary>${(item.schema || []).map((ch) => this._field(ch)).join("")}</details>`;
        }
        return this._field(item);
      })
      .join("");
    this.shadowRoot.innerHTML = style + body;
    for (const el of this.shadowRoot.querySelectorAll("[data-name]")) {
      const evt = el.tagName === "SELECT" || el.type === "checkbox" ? "change" : "input";
      el.addEventListener(evt, () => {
        const name = el.dataset.name;
        const v = el.type === "checkbox" ? el.checked : el.value;
        this._data = { ...this._data, [name]: v };
        this.dispatchEvent(new CustomEvent("value-changed", { detail: { value: { ...this._data } } }));
      });
    }
  }
}
customElements.define("ha-form", MockHaForm);

// --- Mock Pool Lab data ----------------------------------------------------

const now = Date.now();
const states = {};
const registry = {};

function makeState(entityId, state, attributes = {}) {
  return {
    entity_id: entityId,
    state,
    attributes: { friendly_name: entityId, ...attributes },
    last_changed: new Date().toISOString(),
    last_updated: new Date().toISOString(),
  };
}

/** Fecha ISO `n` minutos/horas/días antes de ahora. */
function ago({ minutes = 0, hours = 0, days = 0 }) {
  const ms = ((days * 24 + hours) * 60 + minutes) * 60000;
  return new Date(now - ms).toISOString();
}

const SENSOR_SPECS = [
  {
    key: "ph",
    id: "sensor.piscina_ph",
    parameter: "PL pH",
    scenario: "429-pH-PoolLab",
    unit: "pH",
    low: "7.2",
    high: "7.6",
    name: "Lledoner Juando PL pH",
  },
  {
    key: "cloro",
    id: "sensor.piscina_cloro",
    parameter: "PL Chlorine Free",
    scenario: "428-Chlorine-Free",
    unit: "mg/l",
    low: "0.6",
    high: "2.0",
    name: "Lledoner Juando PL Chlorine Free",
  },
  {
    key: "cloro_total",
    id: "sensor.piscina_cloro_total",
    parameter: "PL Chlorine Total",
    scenario: "421-Chlorine-Total",
    unit: "mg/l",
    low: "0.6",
    high: "2.0",
    name: "Lledoner Juando PL Chlorine Total",
  },
  {
    key: "cloro_combinado",
    id: "sensor.piscina_cloro_combinado",
    parameter: "PL Chlorine Combined",
    unit: "mg/l",
    low: "0.0",
    high: "0.2",
    name: "Lledoner Juando PL Chlorine Combined",
  },
  {
    key: "alcalinidad",
    id: "sensor.piscina_alcalinidad",
    parameter: "PL Alkalinity",
    scenario: "430-Total-Alkalinity",
    unit: "mg/l",
    low: "80",
    high: "160",
    name: "Lledoner Juando PL Alkalinity",
  },
  {
    key: "acido_cianurico",
    id: "sensor.piscina_acido_cianurico",
    parameter: "PL Cyanuric Acid",
    scenario: "431-Cyanuric-Acid",
    unit: "mg/l",
    low: "20",
    high: "50",
    name: "Lledoner Juando PL Cyanuric Acid",
  },
  {
    key: "fosfatos",
    id: "sensor.piscina_fosfatos",
    parameter: "PL Phosphate",
    unit: "mg/l",
    low: "0.05",
    high: "0.1",
    name: "Lledoner Juando PL Phosphate",
  },
];

const SCENARIOS = {
  mixto: {
    ph: ["7.3", { minutes: 95 }],
    cloro: ["1.2", { minutes: 45 }],
    cloro_total: ["1.4", { hours: 3 }],
    cloro_combinado: ["0.2", { hours: 3 }],
    alcalinidad: ["120", { hours: 3 }],
    acido_cianurico: ["68", { days: 1 }],
    fosfatos: ["0.15", { days: 2 }],
  },
  ok: {
    ph: ["7.4", { minutes: 20 }],
    cloro: ["1.5", { minutes: 20 }],
    cloro_total: ["1.7", { minutes: 20 }],
    cloro_combinado: ["0.1", { minutes: 20 }],
    alcalinidad: ["110", { minutes: 20 }],
    acido_cianurico: ["35", { minutes: 20 }],
    fosfatos: ["0.07", { minutes: 20 }],
  },
  bajo: {
    ph: ["7.0", { hours: 1 }],
    cloro: ["0.3", { hours: 2 }],
    cloro_total: ["0.4", { hours: 2 }],
    cloro_combinado: ["0.05", { hours: 2 }],
    alcalinidad: ["60", { hours: 5 }],
    acido_cianurico: ["15", { hours: 5 }],
    fosfatos: ["0.02", { days: 1 }],
  },
  "sin-datos": {
    ph: ["unavailable", null],
    cloro: ["1.2", { hours: 2 }],
    cloro_total: ["1.4", { hours: 2 }],
    cloro_combinado: ["unknown", null],
    alcalinidad: ["120", { hours: 6 }],
    acido_cianurico: ["35", { hours: 6 }],
    fosfatos: ["0.08", { hours: 6 }],
  },
  "sin-sensores": {},
};

function clearPoolLab() {
  for (const id of Object.keys(states)) {
    if (registry[id]?.platform === "poollab") {
      delete states[id];
      delete registry[id];
    }
  }
}

function applyScenario(name) {
  clearPoolLab();
  // Sensor ajeno a Pool Lab con un atributo `parameter` parecido: no debe detectarse.
  states["sensor.otro_ph"] = makeState("sensor.otro_ph", "7.9", {
    friendly_name: "Otro pH",
    parameter: "PL pH",
    ideal_low: "7.0",
    ideal_high: "7.8",
    measured_at: ago({ minutes: 5 }),
  });
  registry["sensor.otro_ph"] = {
    entity_id: "sensor.otro_ph",
    platform: "template",
    device_id: null,
    original_name: "Otro pH",
  };

  const data = SCENARIOS[name] || SCENARIOS.mixto;
  SENSOR_SPECS.forEach((spec, index) => {
    const entry = data[spec.key];
    if (!entry) return;
    const [value, timeAgo] = entry;
    const numeric = Number.parseFloat(value);
    const low = Number.parseFloat(spec.low);
    const high = Number.parseFloat(spec.high);
    const inRange = Number.isFinite(numeric) && numeric >= low && numeric <= high;
    const attrs = {
      friendly_name: spec.name,
      unit_of_measurement: spec.unit,
      parameter: spec.parameter,
      ideal_low: spec.low,
      ideal_high: spec.high,
      ideal_status: Number.isFinite(numeric) ? (inRange ? "Ok" : "Corregir") : "",
      value_out_of_range: Number.isFinite(numeric) ? !inRange : false,
      device_serial: "B124567",
      operator_name: "Juando",
      comment: "",
      scenario: spec.scenario || "",
      measure: 1000 + index,
    };
    if (timeAgo) attrs.measured_at = ago(timeAgo);
    states[spec.id] = makeState(spec.id, value, attrs);
    registry[spec.id] = {
      entity_id: spec.id,
      platform: "poollab",
      device_id: "poollab_account",
      original_name: spec.name,
    };
  });
}

applyScenario(scenario);

const hass = {
  states,
  entities: registry,
  language: lang,
  locale: { language: lang },
  callService() {
    return Promise.resolve();
  },
};

// --- Boot -------------------------------------------------------------------

await import("../dist/pool-lab-card.js");

const root = document.getElementById("root");
const editorHost = document.getElementById("editor-host");
let card = null;
let editor = null;

function pushHass() {
  if (card) card.hass = hass;
  if (editor) editor.hass = hass;
}

window.addEventListener("hass-more-info", (ev) => {
  window.__lastMoreInfo = ev.detail;
});

if (params.get("editor")) {
  root.innerHTML = "";
  editorHost.hidden = false;
  editor = document.createElement("pool-lab-card-editor");
  editor.hass = hass;
  editor.setConfig({});
  editor.addEventListener("config-changed", (ev) => {
    window.__editorConfig = ev.detail.config;
    // Home Assistant devuelve la configuración al editor; imitamos ese eco.
    editor.setConfig(ev.detail.config);
  });
  editorHost.append(editor);
  window.__editor = editor;
} else {
  card = document.createElement("pool-lab-card");
  card.setConfig({
    type: "custom:pool-lab-card",
    ...(params.get("config") ? JSON.parse(params.get("config")) : {}),
  });
  root.appendChild(card);
  card.hass = hass;
  window.__card = card;
}

await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
window.__pushHass = pushHass;
window.__ready = true;
