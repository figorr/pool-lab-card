import { resolveLanguage, t } from "./translations.js";
import { EDITOR_TAG } from "./constants.js";
import { resolveConfig } from "./config.js";
import {
  SENSOR_KEYS,
  autoEntity,
  countDetectedSensors,
  defaultEntity,
} from "./entities.js";

const LANGUAGES = [
  { value: "auto", labelKey: "editor_language_auto" },
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
  { value: "ca", label: "Català" },
];

const COLUMN_VALUES = ["auto", "1", "2", "3"];

class PoolLabCardEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = {};
    this._hass = null;
    this._form = null;
    this._note = null;
    this._data = {};
  }

  setConfig(config) {
    const next = JSON.parse(JSON.stringify(config || {}));
    // Home Assistant devuelve el propio cambio; reconstruir en ese caso
    // cerraría el desplegable o haría perder el foco al escribir.
    const echo = JSON.stringify(next) === JSON.stringify(this._config);
    this._config = next;
    if (this._hass && !(echo && this._form)) this._render();
  }

  set hass(hass) {
    this._hass = hass;
    if (this._form) {
      this._form.hass = hass;
      this._renderNote();
    } else {
      this._render();
    }
  }

  get hass() {
    return this._hass;
  }

  _lang() {
    return resolveLanguage(this._hass, this._config.language);
  }

  _dispatch() {
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: JSON.parse(JSON.stringify(this._config)) },
        bubbles: true,
        composed: true,
      })
    );
  }

  _formData() {
    const resolved = resolveConfig(this._config);
    const data = {
      language: resolved.language,
      title: this._config.title || "",
      icon: this._config.icon || "",
      columns: resolved.columns === "auto" ? "auto" : String(resolved.columns),
      show_range: resolved.showRange,
      show_measured: resolved.showMeasured,
    };
    for (const key of SENSOR_KEYS) {
      data[`show_${key}`] = resolved.sensors.includes(key);
      data[`ent_${key}`] = resolved.entities[key] || "";
    }
    return data;
  }

  _sensorKeyFor(name) {
    for (const key of SENSOR_KEYS) {
      if (name === `show_${key}` || name === `ent_${key}`) return key;
    }
    return null;
  }

  _label(item) {
    const name = item?.name || "";
    if (!name) return "";
    const lang = this._lang();
    const sensorKey = this._sensorKeyFor(name);
    if (sensorKey) return t(lang, `sensor_${sensorKey}`);
    return t(lang, `editor_${name}`);
  }

  _helper(item) {
    const name = item?.name || "";
    const lang = this._lang();
    if (name === "title") return t(lang, "editor_title_helper");
    if (name === "icon") return t(lang, "editor_icon_helper");
    if (name === "show_range") return t(lang, "editor_show_range_helper");
    if (name === "show_measured") return t(lang, "editor_show_measured_helper");
    for (const key of SENSOR_KEYS) {
      if (name === `ent_${key}`) {
        const auto = autoEntity(this._hass, key);
        if (auto) return t(lang, "editor_entity_helper_auto", { entity: auto });
        return t(lang, "editor_entity_helper_missing", { entity: defaultEntity(key) });
      }
    }
    return undefined;
  }

  _schema() {
    const L = (key) => t(this._lang(), key);

    const general = [
      {
        name: "language",
        selector: {
          select: {
            mode: "dropdown",
            options: LANGUAGES.map(({ value, label, labelKey }) => ({
              value,
              label: label || L(labelKey),
            })),
          },
        },
      },
      { name: "title", selector: { text: {} } },
      { name: "icon", selector: { icon: {} } },
    ];

    const columnLabels = {
      auto: "editor_columns_auto",
      1: "editor_columns_1",
      2: "editor_columns_2",
      3: "editor_columns_3",
    };
    const appearance = [
      {
        name: "columns",
        selector: {
          select: {
            mode: "dropdown",
            options: COLUMN_VALUES.map((value) => ({
              value,
              label: L(columnLabels[value]),
            })),
          },
        },
      },
      { name: "show_range", selector: { boolean: {} } },
      { name: "show_measured", selector: { boolean: {} } },
    ];

    const visible = SENSOR_KEYS.map((key) => ({
      name: `show_${key}`,
      selector: { boolean: {} },
    }));
    const entities = SENSOR_KEYS.map((key) => ({
      name: `ent_${key}`,
      selector: { entity: { domain: "sensor" } },
    }));

    return [
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: L("editor_general"),
        icon: "mdi:cog-outline",
        expanded: true,
        schema: general,
      },
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: L("editor_appearance"),
        icon: "mdi:palette",
        expanded: true,
        schema: appearance,
      },
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: L("editor_visible_sensors"),
        icon: "mdi:eye-outline",
        expanded: true,
        schema: visible,
      },
      {
        type: "expandable",
        name: "",
        flatten: true,
        title: L("editor_entities"),
        icon: "mdi:tune-variant",
        expanded: false,
        schema: entities,
      },
    ];
  }

  _render() {
    if (!this._hass) return;
    if (!this._form) {
      const style = document.createElement("style");
      style.textContent = `
        .note {
          display: flex;
          flex-direction: column;
          gap: 4px;
          margin-top: 12px;
          font-size: 12px;
          line-height: 1.5;
          color: var(--secondary-text-color, #727272);
        }
      `;
      this._form = document.createElement("ha-form");
      this._form.computeLabel = (item) => this._label(item);
      this._form.computeHelper = (item) => this._helper(item);
      this._form.addEventListener("value-changed", (ev) => this._valueChanged(ev));
      this._note = document.createElement("div");
      this._note.className = "note";
      this.shadowRoot.append(style, this._form, this._note);
    }
    this._data = this._formData();
    this._form.hass = this._hass;
    this._form.schema = this._schema();
    this._form.data = this._data;
    this._renderNote();
  }

  _renderNote() {
    if (!this._note || !this._hass) return;
    const lang = this._lang();
    const { found, total } = countDetectedSensors(this._hass, this._config);
    const lines = [
      t(lang, "editor_note_detected", { found, total }),
      t(lang, "editor_note_hint"),
    ];
    this._note.replaceChildren(
      ...lines.map((line) => {
        const div = document.createElement("div");
        div.textContent = line;
        return div;
      })
    );
  }

  _valueChanged(ev) {
    ev.stopPropagation();
    const value = { ...(ev.detail?.value || {}) };
    const changed = Object.keys(value).filter(
      (key) => JSON.stringify(value[key]) !== JSON.stringify(this._data[key])
    );
    if (!changed.length) return;
    this._data = value;

    let typing = false;
    for (const key of changed) {
      const raw = value[key];
      const text = typeof raw === "string" ? raw.trim() : raw;

      if (key === "language") {
        if (raw && raw !== "auto") this._config.language = raw;
        else delete this._config.language;
      } else if (key === "title") {
        typing = true;
        if (text) this._config.title = text;
        else delete this._config.title;
      } else if (key === "icon") {
        typing = true;
        if (text) this._config.icon = text;
        else delete this._config.icon;
      } else if (key === "columns") {
        if (raw && raw !== "auto") this._config.columns = Number(raw);
        else delete this._config.columns;
      } else if (key === "show_range") {
        if (raw === true) delete this._config.show_range;
        else this._config.show_range = false;
      } else if (key === "show_measured") {
        if (raw === true) delete this._config.show_measured;
        else this._config.show_measured = false;
      } else if (this._sensorKeyFor(key) && key.startsWith("show_")) {
        const sensorKey = key.slice("show_".length);
        const selected = new Set(resolveConfig(this._config).sensors);
        if (raw) selected.add(sensorKey);
        else selected.delete(sensorKey);
        const sensors = SENSOR_KEYS.filter((k) => selected.has(k));
        if (sensors.length === SENSOR_KEYS.length) delete this._config.sensors;
        else this._config.sensors = sensors;
      } else if (this._sensorKeyFor(key) && key.startsWith("ent_")) {
        const sensorKey = key.slice("ent_".length);
        const entities = { ...(this._config.entities || {}) };
        if (!text) delete entities[sensorKey];
        else entities[sensorKey] = text;
        if (Object.keys(entities).length) this._config.entities = entities;
        else delete this._config.entities;
      }
    }

    this._dispatch();
    if (typing) {
      this._form.data = this._data;
      this._renderNote();
    } else {
      // Home Assistant devuelve la configuración, pero reconstruimos ya para
      // que la interfaz no dependa de ese viaje de ida y vuelta.
      this._render();
    }
  }
}

if (!customElements.get(EDITOR_TAG)) {
  customElements.define(EDITOR_TAG, PoolLabCardEditor);
}

export { PoolLabCardEditor };
