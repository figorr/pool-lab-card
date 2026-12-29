/**
 * Metadatos de los sensores creados por la integración "Pool Lab"
 * (https://github.com/dala318/python_poollab).
 *
 * Cada sensor de la integración expone el atributo `parameter` con el nombre
 * del parámetro medido (por ejemplo "PL pH" o "PL Chlorine Free"), además de
 * `ideal_low`, `ideal_high`, `ideal_status` y `measured_at`.
 *
 * La tarjeta detecta automáticamente esos sensores en `hass.states` (usando el
 * registro de entidades cuando está disponible para confirmar que pertenecen a
 * la integración `poollab`). Si algún sensor se renombra o no se detecta, se
 * puede indicar su entity_id en `entities:` desde YAML o desde el editor.
 */

export const SENSOR_DEFS = [
  {
    key: "ph",
    icon: "mdi:ph",
    defaultEntity: "sensor.piscina_ph",
    // El atributo `parameter` puede llegar como "PL pH" o "pH".
    matches: (name) => name === "ph",
  },
  {
    key: "cloro_libre",
    icon: "mdi:water-percent",
    defaultEntity: "sensor.piscina_cloro",
    matches: (name) =>
      name.includes("chlorine free") ||
      name.includes("free chlorine") ||
      name.includes("cloro libre"),
  },
  {
    key: "cloro_total",
    icon: "mdi:water-plus",
    defaultEntity: "sensor.piscina_cloro_total",
    matches: (name) =>
      name.includes("chlorine total") ||
      name.includes("total chlorine") ||
      name.includes("cloro total"),
  },
  {
    key: "cloro_combinado",
    icon: "mdi:flask-outline",
    defaultEntity: "sensor.piscina_cloro_combinado",
    matches: (name) =>
      name.includes("chlorine combined") ||
      name.includes("combined chlorine") ||
      name.includes("cloro combinado"),
  },
  {
    key: "alcalinidad",
    icon: "mdi:waves",
    defaultEntity: "sensor.piscina_alcalinidad",
    matches: (name) =>
      name.includes("alkalinity") ||
      name.includes("alcalinidad") ||
      name.includes("alcalinitat") ||
      name.includes("t alka"),
  },
  {
    key: "acido_cianurico",
    icon: "mdi:shield-sun-outline",
    defaultEntity: "sensor.piscina_acido_cianurico",
    matches: (name) =>
      name.includes("cyanuric") ||
      name.includes("isocyanuric") ||
      name.includes("cianuric") ||
      name.includes("cianurico"),
  },
  {
    key: "fosfatos",
    icon: "mdi:molecule",
    defaultEntity: "sensor.piscina_fosfatos",
    matches: (name) => name.includes("phosphat") || name.includes("fosfat"),
  },
];

export const SENSOR_KEYS = SENSOR_DEFS.map((def) => def.key);

/** Entity_ids por defecto de la instalación de referencia (se usan como último recurso). */
export const DEFAULT_ENTITIES = Object.fromEntries(
  SENSOR_DEFS.map((def) => [def.key, def.defaultEntity])
);

export function defaultEntity(key) {
  return Object.prototype.hasOwnProperty.call(DEFAULT_ENTITIES, key)
    ? DEFAULT_ENTITIES[key]
    : "";
}

/** Normaliza el atributo `parameter`: minúsculas, sin acentos y sin separadores raros. */
export function normalizeParameter(raw) {
  return String(raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

/** Devuelve la clave de sensor (ph, cloro_libre, ...) que corresponde a un `parameter`. */
export function matchSensorKey(parameter) {
  let name = normalizeParameter(parameter);
  if (!name) return null;
  // Los parámetros de Pool Lab suelen empezar por "PL " ("PL pH", "PL Chlorine Free"...).
  if (name.startsWith("pl ")) name = name.slice(3).trim();
  for (const def of SENSOR_DEFS) {
    if (def.matches(name)) return def.key;
  }
  return null;
}

function isPoolLabState(id, stateObj, registry) {
  if (!id.startsWith("sensor.") || !stateObj) return false;
  const attrs = stateObj.attributes || {};
  if (typeof attrs.parameter !== "string" || !attrs.parameter.trim()) return false;

  const reg = registry && Object.prototype.hasOwnProperty.call(registry, id) ? registry[id] : null;
  if (reg && reg.platform && reg.platform !== "poollab") return false;
  if (!reg) {
    // Sin registro de entidades: exigimos algún atributo propio de la integración.
    return (
      "measured_at" in attrs ||
      "ideal_low" in attrs ||
      "ideal_high" in attrs ||
      "scenario" in attrs
    );
  }
  return true;
}

/**
 * Busca en `hass.states` los sensores de Pool Lab y devuelve un mapa
 * `clave -> entity_id`. Si hay varios sensores para el mismo parámetro
 * (varias cuentas o dispositivos), se prefiere el entity_id por defecto.
 */
export function detectPoolLabSensors(hass) {
  const states = hass?.states || {};
  const registry = hass?.entities || null;
  const found = {};
  for (const id of Object.keys(states).sort()) {
    const stateObj = states[id];
    if (!isPoolLabState(id, stateObj, registry)) continue;
    const key = matchSensorKey(stateObj.attributes?.parameter);
    if (!key) continue;
    if (!found[key] || id === defaultEntity(key)) found[key] = id;
  }
  return found;
}

/**
 * Entidad que se usaría automáticamente para `key` (sin contar overrides de
 * la configuración): sensor detectado o, como último recurso, el entity_id
 * por defecto si existe en Home Assistant.
 */
export function autoEntity(hass, key) {
  const detected = detectPoolLabSensors(hass);
  if (detected[key]) return detected[key];
  const fallback = defaultEntity(key);
  return fallback && hass?.states?.[fallback] ? fallback : "";
}

/**
 * Mapa efectivo `clave -> entity_id` para la configuración dada:
 * override explícito > sensor detectado > entity_id por defecto (si existe).
 * Una clave puede quedar como cadena vacía si no se encuentra nada.
 */
export function resolveEntities(hass, config) {
  const overrides =
    config && typeof config.entities === "object" && config.entities !== null && !Array.isArray(config.entities)
      ? config.entities
      : {};
  const detected = detectPoolLabSensors(hass);
  const states = hass?.states || {};
  const resolved = {};
  for (const key of SENSOR_KEYS) {
    const raw = overrides[key];
    const override = typeof raw === "string" ? raw.trim() : "";
    let id = override || detected[key] || "";
    if (!id) {
      const fallback = defaultEntity(key);
      if (fallback && states[fallback]) id = fallback;
    }
    resolved[key] = id;
  }
  return resolved;
}

/** Cuántas de las entidades efectivas existen ahora mismo en `hass.states`. */
export function countDetectedSensors(hass, config) {
  const states = hass?.states || {};
  const ids = resolveEntities(hass, config);
  let found = 0;
  for (const id of Object.values(ids)) {
    if (id && states[id]) found += 1;
  }
  return { found, total: SENSOR_KEYS.length };
}
