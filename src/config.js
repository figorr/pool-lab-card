import {
  COLUMN_OPTIONS,
  DEFAULT_COLUMNS,
  DEFAULT_ICON,
  DEFAULT_LANGUAGE,
  DEFAULT_TITLE,
  LANGUAGES,
} from "./constants.js";
import { SENSOR_KEYS } from "./entities.js";

function normalizeLanguage(value) {
  const lang = String(value ?? "").trim().toLowerCase();
  return LANGUAGES.includes(lang) ? lang : DEFAULT_LANGUAGE;
}

function normalizeColumns(value) {
  if (value === null || value === undefined || value === "") return DEFAULT_COLUMNS;
  const raw = String(value).trim().toLowerCase();
  if (raw === "auto") return DEFAULT_COLUMNS;
  if (COLUMN_OPTIONS.includes(raw)) return Number(raw);
  return DEFAULT_COLUMNS;
}

/**
 * Resuelve la configuración de la tarjeta combinando valores por defecto y
 * overrides de YAML:
 *
 * - `language`: "auto" | "es" | "en" | "ca".
 * - `title`, `icon`: textos opcionales.
 * - `columns`: "auto" | 1 | 2 | 3 (también acepta "1", "2", "3").
 * - `show_range`: boolean (por defecto true) → barra de rango ideal.
 * - `show_measured`: boolean (por defecto true) → hora de la última medición.
 * - `sensors`: lista de claves visibles; si se omite se muestran los 7.
 * - `entities`: mapa clave -> entity_id; vacío = detección automática.
 */
export function resolveConfig(config) {
  const cfg = config && typeof config === "object" && !Array.isArray(config) ? config : {};

  let sensors = [...SENSOR_KEYS];
  if (Array.isArray(cfg.sensors)) {
    const wanted = new Set(cfg.sensors.map((s) => String(s).trim()));
    sensors = SENSOR_KEYS.filter((key) => wanted.has(key));
  }

  const rawEntities =
    cfg.entities && typeof cfg.entities === "object" && !Array.isArray(cfg.entities) ? cfg.entities : {};
  const entities = {};
  for (const key of SENSOR_KEYS) {
    const raw = rawEntities[key];
    entities[key] = typeof raw === "string" ? raw.trim() : "";
  }

  return {
    title: typeof cfg.title === "string" && cfg.title.trim() ? cfg.title.trim() : DEFAULT_TITLE,
    icon: typeof cfg.icon === "string" && cfg.icon.trim() ? cfg.icon.trim() : DEFAULT_ICON,
    language: normalizeLanguage(cfg.language),
    columns: normalizeColumns(cfg.columns),
    showRange: cfg.show_range !== false,
    showMeasured: cfg.show_measured !== false,
    sensors,
    entities,
  };
}
