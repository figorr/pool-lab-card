import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import { resolveConfig } from "../src/config.js";
import { SENSOR_KEYS } from "../src/entities.js";
import { DEFAULT_ICON, DEFAULT_TITLE } from "../src/constants.js";

function readTranslations(lang) {
  return JSON.parse(
    readFileSync(new URL(`../src/translations/${lang}.json`, import.meta.url), "utf8")
  );
}

test("resolveConfig aplica los valores por defecto", () => {
  const resolved = resolveConfig({});
  assert.equal(resolved.title, DEFAULT_TITLE);
  assert.equal(resolved.icon, DEFAULT_ICON);
  assert.equal(resolved.language, "auto");
  assert.equal(resolved.columns, "auto");
  assert.equal(resolved.showRange, true);
  assert.equal(resolved.showMeasured, true);
  assert.deepEqual(resolved.sensors, SENSOR_KEYS);
  for (const key of SENSOR_KEYS) assert.equal(resolved.entities[key], "");
});

test("resolveConfig normaliza título, icono e idioma", () => {
  const resolved = resolveConfig({
    title: "  Piscina  ",
    icon: " mdi:waves ",
    language: "EN",
  });
  assert.equal(resolved.title, "Piscina");
  assert.equal(resolved.icon, "mdi:waves");
  assert.equal(resolved.language, "en");

  assert.equal(resolveConfig({ language: "fr" }).language, "auto");
  assert.equal(resolveConfig({ language: "ca" }).language, "ca");
  assert.equal(resolveConfig({ title: "   " }).title, DEFAULT_TITLE);
  assert.equal(resolveConfig({ icon: "" }).icon, DEFAULT_ICON);
});

test("resolveConfig admite columnas como número o texto", () => {
  assert.equal(resolveConfig({ columns: 2 }).columns, 2);
  assert.equal(resolveConfig({ columns: "3" }).columns, 3);
  assert.equal(resolveConfig({ columns: 1 }).columns, 1);
  assert.equal(resolveConfig({ columns: "auto" }).columns, "auto");
  assert.equal(resolveConfig({ columns: 9 }).columns, "auto");
  assert.equal(resolveConfig({ columns: "muchas" }).columns, "auto");
  assert.equal(resolveConfig({ columns: "" }).columns, "auto");
});

test("resolveConfig filtra sensores visibles y respeta el orden canónico", () => {
  const resolved = resolveConfig({ sensors: ["fosfatos", "ph", "desconocido"] });
  assert.deepEqual(resolved.sensors, ["ph", "fosfatos"]);
  assert.deepEqual(resolveConfig({ sensors: [] }).sensors, []);
  assert.deepEqual(resolveConfig({ sensors: "ph" }).sensors, SENSOR_KEYS);
});

test("resolveConfig recorta overrides de entidades e ignora claves desconocidas", () => {
  const resolved = resolveConfig({
    entities: {
      ph: "  sensor.otra_ph ",
      cloro_libre: 42,
      desconocido: "sensor.x",
    },
  });
  assert.equal(resolved.entities.ph, "sensor.otra_ph");
  assert.equal(resolved.entities.cloro_libre, "");
  assert.equal(Object.hasOwn(resolved.entities, "desconocido"), false);
  assert.deepEqual(Object.keys(resolved.entities), SENSOR_KEYS);
});

test("resolveConfig soporta booleanos para show_range y show_measured", () => {
  const resolved = resolveConfig({ show_range: false, show_measured: false });
  assert.equal(resolved.showRange, false);
  assert.equal(resolved.showMeasured, false);
  assert.equal(resolveConfig({ show_range: "no" }).showRange, true);
  assert.equal(resolveConfig({ show_measured: 0 }).showMeasured, true);
});

test("resolveConfig tolera configuraciones nulas o no válidas", () => {
  assert.deepEqual(resolveConfig(null), resolveConfig({}));
  assert.deepEqual(resolveConfig(undefined), resolveConfig({}));
  assert.deepEqual(resolveConfig([]), resolveConfig({}));
  assert.deepEqual(resolveConfig({ entities: [] }), resolveConfig({}));
});

test("las traducciones es/en/ca tienen exactamente las mismas claves y marcadores", () => {
  const es = readTranslations("es");
  const en = readTranslations("en");
  const ca = readTranslations("ca");
  const esKeys = Object.keys(es).sort();
  assert.deepEqual(Object.keys(en).sort(), esKeys);
  assert.deepEqual(Object.keys(ca).sort(), esKeys);

  const placeholders = (text) => [...String(text).matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
  for (const key of esKeys) {
    for (const [lang, dict] of Object.entries({ es, en, ca })) {
      assert.equal(typeof dict[key], "string", `${lang}.${key}`);
      assert.ok(dict[key].trim().length > 0, `${lang}.${key} vacío`);
      assert.deepEqual(placeholders(dict[key]), placeholders(es[key]), `${lang}.${key}`);
    }
  }
  for (const key of SENSOR_KEYS) {
    for (const dict of [es, en, ca]) assert.ok(dict[`sensor_${key}`], `falta sensor_${key}`);
  }
});
