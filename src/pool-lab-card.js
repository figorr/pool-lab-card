import "./pool-lab-card-editor.js";
import { resolveLanguage, t } from "./translations.js";
import { resolveConfig } from "./config.js";
import { SENSOR_DEFS, resolveEntities } from "./entities.js";
import {
  classifyMeasurement,
  latestMeasurement,
  rangeGeometry,
  summarize,
} from "./logic.js";
import {
  decimalsFor,
  escapeHtml,
  formatFullDate,
  formatNumber,
  formatRange,
  formatRelativeTime,
} from "./format.js";
import { CARD_CSS } from "./styles.js";
import { CARD_TAG, CARD_VERSION, EDITOR_TAG } from "./constants.js";

/** Icono del chip de estado de cada tile. */
const STATUS_ICONS = {
  ok: "mdi:check-circle-outline",
  low: "mdi:alert-circle-outline",
  high: "mdi:alert-circle-outline",
  unknown: "mdi:help-circle-outline",
  unavailable: "mdi:cloud-off-outline",
};

/** Icono del chip de resumen de la cabecera. */
const SUMMARY_ICONS = {
  ok: "mdi:check-circle-outline",
  warn: "mdi:alert-circle-outline",
  muted: "mdi:cloud-off-outline",
};

/** Cada cuánto se refresca el tiempo relativo ("hace 2 h"). */
const TICK_MS = 30000;

class PoolLabCard extends HTMLElement {
  static async getConfigElement() {
    await customElements.whenDefined(EDITOR_TAG);
    return document.createElement(EDITOR_TAG);
  }

  static getStubConfig() {
    return {};
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
    this._config = null;
    this._resolved = null;
    this._hass = null;
    this._lastSig = null;
    this._raf = null;
    this._ticker = null;
    this._connected = false;
    this.shadowRoot.addEventListener("click", (ev) => this._handleClick(ev));
  }

  setConfig(config) {
    if (!config || typeof config !== "object" || Array.isArray(config)) {
      throw new Error("La configuración de pool-lab-card no es válida");
    }
    this._config = { ...config };
    this._resolved = resolveConfig(this._config);
    this._lastSig = null;
    this._requestRender(true);
  }

  getConfig() {
    return this._config || {};
  }

  set hass(hass) {
    this._hass = hass;
    this._requestRender();
  }

  get hass() {
    return this._hass;
  }

  connectedCallback() {
    this._connected = true;
    if (!this._ticker) {
      this._ticker = setInterval(() => this._requestRender(), TICK_MS);
    }
    this._requestRender();
  }

  disconnectedCallback() {
    this._connected = false;
    if (this._ticker) {
      clearInterval(this._ticker);
      this._ticker = null;
    }
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  getCardSize() {
    const resolved = this._resolved || resolveConfig(this._config || {});
    const cols = resolved.columns === "auto" ? 2 : resolved.columns;
    if (!resolved.sensors.length) return 3;
    return 2 + Math.ceil(resolved.sensors.length / cols) * 2;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  _requestRender(force = false) {
    if (!this._config || !this._hass) return;
    if (!this._connected) {
      this._render(force);
      return;
    }
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = null;
      this._render(force);
    });
  }

  /* ------------------------------ Modelo ------------------------------ */

  _buildModel(now = Date.now()) {
    const resolved = this._resolved || resolveConfig(this._config || {});
    const lang = resolveLanguage(this._hass, resolved.language);
    const entities = resolveEntities(this._hass, this._config);
    const states = this._hass?.states || {};

    const tiles = [];
    for (const key of resolved.sensors) {
      const def = SENSOR_DEFS.find((item) => item.key === key);
      const entityId = entities[key];
      const stateObj = entityId ? states[entityId] : null;
      if (!def || !entityId || !stateObj) continue;

      const classified = classifyMeasurement(stateObj);
      const attrs = stateObj.attributes || {};
      const unit = typeof attrs.unit_of_measurement === "string" ? attrs.unit_of_measurement.trim() : "";
      const valueText =
        classified.value !== null
          ? formatNumber(classified.value, lang, decimalsFor(classified.value, stateObj.state))
          : "—";
      const rangeText = classified.hasRange
        ? t(lang, "ideal_range", { range: formatRange(classified.low, classified.high, lang) })
        : classified.status === "unavailable"
          ? ""
          : t(lang, "no_range");
      const geometry =
        resolved.showRange && classified.hasRange
          ? rangeGeometry(classified.value, classified.low, classified.high)
          : null;

      tiles.push({
        key,
        entityId,
        icon: def.icon,
        name: t(lang, `sensor_${key}`),
        status: classified.status,
        statusLabel: t(lang, `status_${classified.status}`),
        valueText,
        unit,
        rangeText,
        geometry,
        measuredAt: classified.measuredAt,
        relTime: classified.measuredAt ? formatRelativeTime(classified.measuredAt, lang, now) : "",
        fullDate: classified.measuredAt ? formatFullDate(classified.measuredAt, lang) : "",
      });
    }

    return {
      resolved,
      lang,
      entities,
      tiles,
      summary: summarize(tiles),
      last: latestMeasurement(tiles),
      now,
    };
  }

  /* ------------------------------ Render ------------------------------ */

  _signature(model) {
    return JSON.stringify({
      lang: model.lang,
      resolved: model.resolved,
      summary: model.summary,
      last: model.last ? model.last.getTime() : null,
      tiles: model.tiles.map((tile) => [
        tile.key,
        tile.entityId,
        tile.status,
        tile.valueText,
        tile.unit,
        tile.rangeText,
        tile.relTime,
        tile.fullDate,
        tile.geometry
          ? [tile.geometry.zoneStart, tile.geometry.zoneEnd, tile.geometry.marker]
          : null,
      ]),
    });
  }

  _render(force = false) {
    if (!this._config || !this._hass) return;
    const model = this._buildModel();
    const sig = this._signature(model);
    if (!force && sig === this._lastSig) return;
    this._lastSig = sig;

    const template = document.createElement("template");
    template.innerHTML = `<style>${CARD_CSS}</style>${this._html(model)}`;
    this.shadowRoot.replaceChildren(template.content);
  }

  _html(model) {
    const { resolved, lang, tiles, summary, last, now } = model;

    const rel = resolved.showMeasured && last ? formatRelativeTime(last, lang, now) : "";
    const subtitle = rel
      ? `${t(lang, "subtitle")} · ${t(lang, "updated_short", { time: rel })}`
      : t(lang, "subtitle");

    let body;
    let summaryText = "";
    if (!resolved.sensors.length) {
      body = this._emptyHtml(lang, "no_visible_sensors", "mdi:eye-outline");
    } else if (!tiles.length) {
      body = this._emptyHtml(lang, "no_sensors", "mdi:flask-outline");
    } else {
      summaryText =
        summary.key === "summary_out"
          ? t(lang, summary.key, { count: summary.count })
          : t(lang, summary.key);
      const cols = resolved.columns === "auto" ? "auto" : String(resolved.columns);
      const tilesHtml = tiles
        .map((tile) => this._tileHtml(tile, lang, resolved))
        .join("");
      body = `<div class="grid cols-${cols}">${tilesHtml}</div>`;
    }

    const summaryHtml = summaryText
      ? `<span class="summary tone-${summary.tone}"><ha-icon icon="${SUMMARY_ICONS[summary.tone]}"></ha-icon>${escapeHtml(summaryText)}</span>`
      : "";

    return `
      <div class="card">
        <div class="head">
          <div class="brand">
            <div class="logo"><ha-icon icon="${escapeHtml(resolved.icon)}"></ha-icon></div>
            <div class="titles">
              <div class="title">${escapeHtml(resolved.title)}</div>
              <div class="subtitle">${escapeHtml(subtitle)}</div>
            </div>
          </div>
          ${summaryHtml}
        </div>
        ${body}
      </div>`;
  }

  _tileHtml(tile, lang, resolved) {
    const valueWithUnit = [tile.valueText, tile.status === "unavailable" ? "" : tile.unit]
      .filter(Boolean)
      .join(" ");
    const aria = t(lang, "tile_aria", {
      name: tile.name,
      value: valueWithUnit,
      status: tile.statusLabel,
    });

    let bar = "";
    if (resolved.showRange && tile.geometry) {
      const g = tile.geometry;
      const zoneStyle = `left:${g.zoneStart.toFixed(1)}%;width:${(g.zoneEnd - g.zoneStart).toFixed(1)}%`;
      const marker =
        g.marker === null
          ? ""
          : `<span class="bar-marker" style="left:${g.marker.toFixed(1)}%"></span>`;
      bar = `<span class="bar" aria-hidden="true"><span class="bar-track"><span class="bar-zone" style="${zoneStyle}"></span>${marker}</span></span>`;
    }

    const footParts = [];
    if (tile.rangeText) {
      footParts.push(`<span class="ideal">${escapeHtml(tile.rangeText)}</span>`);
    }
    if (resolved.showMeasured && tile.relTime) {
      footParts.push(
        `<span class="when" title="${escapeHtml(tile.fullDate)}"><ha-icon icon="mdi:clock-outline"></ha-icon>${escapeHtml(tile.relTime)}</span>`
      );
    }
    const foot = footParts.length
      ? `<span class="tile-foot">${footParts.join("")}</span>`
      : "";
    const unit =
      tile.unit && tile.status !== "unavailable"
        ? `<span class="unit">${escapeHtml(tile.unit)}</span>`
        : "";

    return `
      <button type="button" class="tile status-${tile.status}" data-entity="${escapeHtml(tile.entityId)}" aria-label="${escapeHtml(aria)}">
        <span class="tile-head">
          <span class="tile-icon"><ha-icon icon="${escapeHtml(tile.icon)}"></ha-icon></span>
          <span class="tile-name">${escapeHtml(tile.name)}</span>
        </span>
        <span class="tile-value-row">
          <span class="tile-value"><span class="value">${escapeHtml(tile.valueText)}</span>${unit}</span>
          <span class="chip"><ha-icon icon="${STATUS_ICONS[tile.status] || STATUS_ICONS.unknown}"></ha-icon>${escapeHtml(tile.statusLabel)}</span>
        </span>
        ${bar}
        ${foot}
      </button>`;
  }

  _emptyHtml(lang, key, icon) {
    return `<div class="empty"><ha-icon icon="${icon}"></ha-icon><span>${escapeHtml(t(lang, key))}</span></div>`;
  }

  /* ------------------------------ Eventos ------------------------------ */

  _handleClick(ev) {
    const target = ev.target instanceof Element ? ev.target.closest("[data-entity]") : null;
    if (!target) return;
    const entityId = target.getAttribute("data-entity");
    if (!entityId) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", {
        detail: { entityId },
        bubbles: true,
        composed: true,
      })
    );
  }
}

if (!customElements.get(CARD_TAG)) {
  customElements.define(CARD_TAG, PoolLabCard);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((entry) => entry.type === CARD_TAG)) {
  window.customCards.push({
    type: CARD_TAG,
    name: "Pool Lab Card",
    description:
      "Muestra las mediciones de calidad del agua de Pool Lab (pH, cloro, alcalinidad, ácido cianúrico y fosfatos) con su rango ideal.",
    preview: true,
    documentationURL: "https://github.com/figorr/pool-lab-card",
  });
}

console.info(
  `%c POOL-LAB-CARD %c v${CARD_VERSION} `,
  "color:#fff;background:#0ea5e9;font-weight:700;padding:2px 4px;border-radius:4px 0 0 4px",
  "color:#0ea5e9;background:#fff;font-weight:700;padding:2px 4px;border-radius:0 4px 4px 0"
);
