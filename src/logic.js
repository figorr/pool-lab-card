/** Lógica de clasificación y geometría de la barra de rango. */

import { parseDate } from "./format.js";

const LOW_WORDS = new Set(["low", "bajo", "baja", "baix", "baixa", "basso", "bassa"]);
const HIGH_WORDS = new Set(["high", "alto", "alta", "alt", "elevado", "elevada"]);
const OK_WORDS = new Set(["ok", "okay", "good", "optimal", "optimo", "optima", "optim", "correct", "correcto", "correcta", "fine", "normal", "be"]);

export function toNumber(value) {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const text = value.trim().replace(",", ".");
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function foldText(value) {
  return String(value ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

/** true si la entidad no tiene un estado utilizable (unknown, unavailable, vacío...). */
export function isUnavailable(stateObj) {
  if (!stateObj) return true;
  const raw = String(stateObj.state ?? "").trim().toLowerCase();
  return !raw || raw === "unknown" || raw === "unavailable";
}

/**
 * Clasifica una medición de Pool Lab.
 *
 * - `value`, `low`, `high`: números o null.
 * - `hasRange`: hay límites ideales utilizables.
 * - `status`: "ok" | "low" | "high" | "unknown" | "unavailable".
 *   "unknown" = hay valor pero no hay rango con el que compararlo.
 *   "unavailable" = la entidad no tiene un estado numérico utilizable.
 */
export function classifyMeasurement(stateObj) {
  const attrs = stateObj?.attributes || {};
  const low = toNumber(attrs.ideal_low);
  const high = toNumber(attrs.ideal_high);
  const hasRange = low !== null && high !== null && low <= high;
  const measuredAt = parseDate(attrs.measured_at);
  const unavailable = isUnavailable(stateObj);
  const value = unavailable ? null : toNumber(stateObj?.state);

  let status;
  if (unavailable || value === null) {
    status = "unavailable";
  } else if (hasRange) {
    status = value < low ? "low" : value > high ? "high" : "ok";
  } else {
    const words = foldText(attrs.ideal_status).split(/[^a-z]+/).filter(Boolean);
    if (words.some((word) => OK_WORDS.has(word))) status = "ok";
    else if (words.some((word) => LOW_WORDS.has(word))) status = "low";
    else if (words.some((word) => HIGH_WORDS.has(word))) status = "high";
    else status = "unknown";
  }

  return { value, low, high, hasRange, status, measuredAt };
}

/**
 * Posición (en %) de la zona ideal y del marcador dentro de la barra.
 *
 * La escala se centra en el rango ideal: el rango ocupa el tramo central
 * (≈27%–73%) y deja margen a ambos lados para que se vean los valores fuera
 * de rango. Devuelve null si no hay límites válidos.
 */
export function rangeGeometry(value, low, high) {
  if (low === null || high === null || !Number.isFinite(low) || !Number.isFinite(high) || low > high) {
    return null;
  }
  const span = high - low;
  const pad = span > 0 ? span * 0.6 : Math.max(Math.abs(high) * 0.25, 0.5);
  const min = low - pad;
  const max = high + pad;
  const total = max - min;
  if (!(total > 0)) return null;

  let zoneStart = clamp(((low - min) / total) * 100, 0, 100);
  let zoneEnd = clamp(((high - min) / total) * 100, 0, 100);
  if (span === 0) {
    // Un rango ideal de un único valor no tiene anchura: le damos un tramo
    // visible centrado para que la zona verde se siga apreciando.
    zoneStart = 45;
    zoneEnd = 55;
  }
  const marker =
    value === null || !Number.isFinite(value)
      ? null
      : clamp(((value - min) / total) * 100, 2, 98);

  return { zoneStart, zoneEnd, marker };
}

/** Resumen global a partir de la lista de tiles ya clasificados. */
export function summarize(tiles) {
  const total = tiles.length;
  let ok = 0;
  let out = 0;
  let missing = 0;
  for (const tile of tiles) {
    if (tile.status === "ok") ok += 1;
    else if (tile.status === "low" || tile.status === "high") out += 1;
    else missing += 1;
  }
  if (out > 0) return { tone: "warn", key: "summary_out", count: out, ok, out, missing, total };
  if (ok > 0) return { tone: "ok", key: "summary_ok", count: 0, ok, out, missing, total };
  return { tone: "muted", key: "summary_no_data", count: 0, ok, out, missing, total };
}

/** Fecha de medición más reciente de todos los tiles (o null). */
export function latestMeasurement(tiles) {
  let latest = null;
  for (const tile of tiles) {
    if (tile.measuredAt instanceof Date && !Number.isNaN(tile.measuredAt.getTime())) {
      if (!latest || tile.measuredAt.getTime() > latest.getTime()) latest = tile.measuredAt;
    }
  }
  return latest;
}
