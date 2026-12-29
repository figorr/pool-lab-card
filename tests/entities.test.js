import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_ENTITIES,
  SENSOR_DEFS,
  SENSOR_KEYS,
  autoEntity,
  countDetectedSensors,
  defaultEntity,
  detectPoolLabSensors,
  matchSensorKey,
  normalizeParameter,
  resolveEntities,
} from "../src/entities.js";

function poolLabState(parameter, overrides = {}) {
  return {
    entity_id: overrides.entity_id || "sensor.test",
    state: "1.0",
    attributes: {
      parameter,
      ideal_low: "0.5",
      ideal_high: "2.0",
      measured_at: "2026-12-29T10:00:00+00:00",
      ...overrides.attributes,
    },
  };
}

test("hay 7 sensores definidos con claves y entity_ids por defecto válidos", () => {
  assert.equal(SENSOR_KEYS.length, 7);
  assert.deepEqual(SENSOR_KEYS, [
    "ph",
    "cloro_libre",
    "cloro_total",
    "cloro_combinado",
    "alcalinidad",
    "acido_cianurico",
    "fosfatos",
  ]);
  for (const def of SENSOR_DEFS) {
    assert.match(def.defaultEntity, /^sensor\.[a-z0-9_]+$/);
    assert.match(def.icon, /^mdi:/);
  }
  assert.equal(defaultEntity("ph"), DEFAULT_ENTITIES.ph);
  assert.equal(defaultEntity("desconocido"), "");
});

test("normalizeParameter quita acentos, mayúsculas y separadores", () => {
  assert.equal(normalizeParameter("  PL  Chlorine-Free "), "pl chlorine free");
  assert.equal(normalizeParameter("Ácido Cianúrico"), "acido cianurico");
  assert.equal(normalizeParameter(null), "");
});

test("matchSensorKey reconoce los parámetros de Pool Lab", () => {
  const cases = {
    "PL pH": "ph",
    "pH": "ph",
    "PL Chlorine Free": "cloro_libre",
    "Free Chlorine": "cloro_libre",
    "PL Chlorine Total": "cloro_total",
    "PL Chlorine Combined": "cloro_combinado",
    "PL Alkalinity": "alcalinidad",
    "PL T-Alka": "alcalinidad",
    "Total Alkalinity": "alcalinidad",
    "PL Cyanuric Acid": "acido_cianurico",
    "PL Phosphate": "fosfatos",
    "PL Phosphates": "fosfatos",
  };
  for (const [parameter, key] of Object.entries(cases)) {
    assert.equal(matchSensorKey(parameter), key, parameter);
  }
});

test("matchSensorKey no confunde fosfatos con pH ni acepta parámetros desconocidos", () => {
  assert.equal(matchSensorKey("PL Phosphate"), "fosfatos");
  assert.notEqual(matchSensorKey("PL Phosphate"), "ph");
  assert.equal(matchSensorKey("PL Bromine"), null);
  assert.equal(matchSensorKey(""), null);
  assert.equal(matchSensorKey(undefined), null);
});

test("detectPoolLabSensors encuentra los 7 sensores por su atributo parameter", () => {
  const states = {
    "sensor.piscina_ph": poolLabState("PL pH"),
    "sensor.piscina_cloro": poolLabState("PL Chlorine Free"),
    "sensor.piscina_cloro_total": poolLabState("PL Chlorine Total"),
    "sensor.piscina_cloro_combinado": poolLabState("PL Chlorine Combined"),
    "sensor.piscina_alcalinidad": poolLabState("PL Alkalinity"),
    "sensor.piscina_acido_cianurico": poolLabState("PL Cyanuric Acid"),
    "sensor.piscina_fosfatos": poolLabState("PL Phosphate"),
  };
  const found = detectPoolLabSensors({ states });
  assert.deepEqual(found, {
    ph: "sensor.piscina_ph",
    cloro_libre: "sensor.piscina_cloro",
    cloro_total: "sensor.piscina_cloro_total",
    cloro_combinado: "sensor.piscina_cloro_combinado",
    alcalinidad: "sensor.piscina_alcalinidad",
    acido_cianurico: "sensor.piscina_acido_cianurico",
    fosfatos: "sensor.piscina_fosfatos",
  });
});

test("detectPoolLabSensors ignora sensores de otras integraciones si hay registro", () => {
  const states = {
    "sensor.otro_ph": poolLabState("PL pH"),
    "sensor.piscina_ph": poolLabState("PL pH"),
    "sensor.texto_ph": {
      entity_id: "sensor.texto_ph",
      state: "7.0",
      attributes: { parameter: "PL pH" },
    },
  };
  const entities = {
    "sensor.otro_ph": { platform: "template" },
    "sensor.piscina_ph": { platform: "poollab" },
    "sensor.texto_ph": { platform: "poollab" },
  };
  const found = detectPoolLabSensors({ states, entities });
  assert.equal(found.ph, "sensor.piscina_ph");
});

test("detectPoolLabSensors prefiere el entity_id por defecto si hay duplicados", () => {
  const states = {
    "sensor.aaa_ph": poolLabState("PL pH"),
    "sensor.piscina_ph": poolLabState("PL pH"),
  };
  assert.equal(detectPoolLabSensors({ states }).ph, "sensor.piscina_ph");
});

test("resolveEntities aplica prioridad override > detectado > por defecto", () => {
  const states = {
    "sensor.piscina_ph": poolLabState("PL pH"),
    "sensor.piscina_cloro": poolLabState("PL Chlorine Free"),
    // fosfatos: existe el entity_id por defecto pero sin atributo parameter
    "sensor.piscina_fosfatos": { entity_id: "sensor.piscina_fosfatos", state: "0.1", attributes: {} },
  };
  const resolved = resolveEntities(
    { states },
    { entities: { ph: "  sensor.otra_ph  ", cloro_libre: "   ", desconocido: "sensor.x" } }
  );
  assert.equal(resolved.ph, "sensor.otra_ph");
  assert.equal(resolved.cloro_libre, "sensor.piscina_cloro");
  assert.equal(resolved.fosfatos, "sensor.piscina_fosfatos");
  assert.equal(resolved.alcalinidad, "");
  assert.equal(Object.hasOwn(resolved, "desconocido"), false);
});

test("autoEntity devuelve la entidad automática o cadena vacía", () => {
  const hass = {
    states: {
      "sensor.lledoner_ph": poolLabState("PL pH"),
      "sensor.piscina_fosfatos": { entity_id: "sensor.piscina_fosfatos", state: "0.1", attributes: {} },
    },
  };
  assert.equal(autoEntity(hass, "ph"), "sensor.lledoner_ph");
  assert.equal(autoEntity(hass, "fosfatos"), "sensor.piscina_fosfatos");
  assert.equal(autoEntity(hass, "alcalinidad"), "");
  assert.equal(autoEntity(null, "ph"), "");
});

test("countDetectedSensors cuenta las entidades efectivas existentes", () => {
  const hass = {
    states: {
      "sensor.piscina_ph": poolLabState("PL pH"),
      "sensor.piscina_cloro": poolLabState("PL Chlorine Free"),
    },
  };
  assert.deepEqual(countDetectedSensors(hass, {}), { found: 2, total: 7 });
  assert.deepEqual(countDetectedSensors(hass, { entities: { ph: "sensor.no_existe" } }), {
    found: 1,
    total: 7,
  });
});
