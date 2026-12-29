import test from "node:test";
import assert from "node:assert/strict";

import {
  classifyMeasurement,
  clamp,
  foldText,
  isUnavailable,
  latestMeasurement,
  rangeGeometry,
  summarize,
  toNumber,
} from "../src/logic.js";

function state(value, attributes = {}) {
  return { entity_id: "sensor.test", state: value, attributes };
}

test("toNumber acepta números, cadenas y coma decimal", () => {
  assert.equal(toNumber("7.3"), 7.3);
  assert.equal(toNumber("7,3"), 7.3);
  assert.equal(toNumber(120), 120);
  assert.equal(toNumber(" 0.05 "), 0.05);
  assert.equal(toNumber(""), null);
  assert.equal(toNumber("abc"), null);
  assert.equal(toNumber(null), null);
  assert.equal(toNumber(undefined), null);
  assert.equal(toNumber(Infinity), null);
});

test("clamp y foldText funcionan como se espera", () => {
  assert.equal(clamp(5, 0, 10), 5);
  assert.equal(clamp(-1, 0, 10), 0);
  assert.equal(clamp(11, 0, 10), 10);
  assert.equal(foldText("  ÓptimÀ  "), "optima");
});

test("isUnavailable detecta estados no utilizables", () => {
  assert.equal(isUnavailable(state("unavailable")), true);
  assert.equal(isUnavailable(state("unknown")), true);
  assert.equal(isUnavailable(state("")), true);
  assert.equal(isUnavailable(null), true);
  assert.equal(isUnavailable(state("7.3")), false);
});

test("classifyMeasurement clasifica por debajo, dentro y por encima del rango", () => {
  const attrs = {
    ideal_low: "7.2",
    ideal_high: "7.6",
    measured_at: "2026-12-29T10:00:00+00:00",
  };

  const ok = classifyMeasurement(state("7.4", attrs));
  assert.equal(ok.status, "ok");
  assert.equal(ok.value, 7.4);
  assert.equal(ok.low, 7.2);
  assert.equal(ok.high, 7.6);
  assert.equal(ok.hasRange, true);
  assert.ok(ok.measuredAt instanceof Date);

  assert.equal(classifyMeasurement(state("7.2", attrs)).status, "ok");
  assert.equal(classifyMeasurement(state("7.6", attrs)).status, "ok");
  assert.equal(classifyMeasurement(state("7.1", attrs)).status, "low");
  assert.equal(classifyMeasurement(state("7.8", attrs)).status, "high");
});

test("classifyMeasurement usa ideal_status cuando no hay límites numéricos", () => {
  assert.equal(classifyMeasurement(state("7.4", { ideal_status: "Ok" })).status, "ok");
  assert.equal(classifyMeasurement(state("7.4", { ideal_status: "Low" })).status, "low");
  assert.equal(classifyMeasurement(state("7.4", { ideal_status: "High" })).status, "high");
  assert.equal(classifyMeasurement(state("7.4", { ideal_status: "Bajo" })).status, "low");
  assert.equal(classifyMeasurement(state("7.4", { ideal_status: "Alto" })).status, "high");
  assert.equal(classifyMeasurement(state("7.4", { ideal_status: "Corregir" })).status, "unknown");
  const unknown = classifyMeasurement(state("7.4", {}));
  assert.equal(unknown.status, "unknown");
  assert.equal(unknown.hasRange, false);
  assert.equal(unknown.value, 7.4);
});

test("classifyMeasurement marca unavailable si no hay estado numérico", () => {
  assert.equal(classifyMeasurement(state("unavailable", { ideal_low: "7.2", ideal_high: "7.6" })).status, "unavailable");
  assert.equal(classifyMeasurement(state("unknown", { ideal_low: "7.2", ideal_high: "7.6" })).status, "unavailable");
  assert.equal(classifyMeasurement(null).status, "unavailable");
  assert.equal(classifyMeasurement(state("abc", { ideal_low: "7.2", ideal_high: "7.6" })).status, "unavailable");
});

test("rangeGeometry centra la zona ideal y coloca el marcador", () => {
  const center = rangeGeometry(7.4, 7.2, 7.6);
  assert.ok(Math.abs(center.zoneStart - 27.2727) < 0.01);
  assert.ok(Math.abs(center.zoneEnd - 72.7272) < 0.01);
  assert.ok(Math.abs(center.marker - 50) < 0.01);

  const low = rangeGeometry(7.0, 7.2, 7.6);
  assert.ok(low.marker < low.zoneStart);

  const high = rangeGeometry(8.0, 7.2, 7.6);
  assert.ok(high.marker > high.zoneEnd);

  assert.ok(rangeGeometry(0, 7.2, 7.6).marker >= 2);
  assert.ok(rangeGeometry(99, 7.2, 7.6).marker <= 98);
});

test("rangeGeometry admite valores nulos, rangos de un solo punto y datos inválidos", () => {
  const noValue = rangeGeometry(null, 7.2, 7.6);
  assert.equal(noValue.marker, null);
  assert.ok(noValue.zoneEnd > noValue.zoneStart);

  const single = rangeGeometry(10, 10, 10);
  assert.ok(single.zoneEnd > single.zoneStart);
  assert.ok(single.marker >= 2 && single.marker <= 98);

  assert.equal(rangeGeometry(7.4, null, 7.6), null);
  assert.equal(rangeGeometry(7.4, 7.8, 7.2), null);
  const tiny = rangeGeometry(7.4, 0, 0.0000001);
  assert.equal(tiny.marker, 98);
});

test("summarize calcula el tono y el recuento de parámetros fuera de rango", () => {
  const tiles = [
    { status: "ok" },
    { status: "ok" },
    { status: "high" },
    { status: "low" },
    { status: "unknown" },
  ];
  const warn = summarize(tiles);
  assert.equal(warn.tone, "warn");
  assert.equal(warn.key, "summary_out");
  assert.equal(warn.count, 2);
  assert.equal(warn.ok, 2);
  assert.equal(warn.out, 2);
  assert.equal(warn.missing, 1);

  const ok = summarize([{ status: "ok" }, { status: "unknown" }]);
  assert.equal(ok.tone, "ok");
  assert.equal(ok.key, "summary_ok");

  const muted = summarize([{ status: "unavailable" }, { status: "unknown" }]);
  assert.equal(muted.tone, "muted");
  assert.equal(muted.key, "summary_no_data");

  assert.equal(summarize([]).tone, "muted");
});

test("latestMeasurement devuelve la fecha más reciente válida", () => {
  const older = new Date("2026-12-28T10:00:00Z");
  const newer = new Date("2026-12-29T10:00:00Z");
  assert.equal(
    latestMeasurement([
      { measuredAt: older },
      { measuredAt: null },
      { measuredAt: newer },
      { measuredAt: new Date("invalid") },
    ]).getTime(),
    newer.getTime()
  );
  assert.equal(latestMeasurement([{ measuredAt: null }]), null);
});
