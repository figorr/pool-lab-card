import test from "node:test";
import assert from "node:assert/strict";

import {
  decimalsFor,
  escapeHtml,
  formatBound,
  formatFullDate,
  formatNumber,
  formatRange,
  formatRelativeTime,
  localeFor,
  parseDate,
} from "../src/format.js";

test("localeFor asigna la configuración regional de cada idioma", () => {
  assert.equal(localeFor("es"), "es-ES");
  assert.equal(localeFor("en"), "en-GB");
  assert.equal(localeFor("ca"), "ca-ES");
  assert.equal(localeFor("fr"), "es-ES");
});

test("escapeHtml escapa caracteres peligrosos", () => {
  assert.equal(escapeHtml(`<b class="x">'a' & b</b>`), "&lt;b class=&quot;x&quot;&gt;&#39;a&#39; &amp; b&lt;/b&gt;");
  assert.equal(escapeHtml(null), "");
});

test("parseDate acepta ISO, fechas y epoch en segundos o milisegundos", () => {
  assert.equal(parseDate("2026-12-29T10:00:00+00:00").getTime(), Date.UTC(2026, 11, 29, 10, 0, 0));
  assert.equal(parseDate(1767002400).getTime(), 1767002400000);
  assert.equal(parseDate(1767002400000).getTime(), 1767002400000);
  assert.equal(parseDate(""), null);
  assert.equal(parseDate("no es una fecha"), null);
  assert.equal(parseDate(null), null);
});

test("decimalsFor conserva una precisión razonable según la magnitud", () => {
  assert.equal(decimalsFor(7.3, "7.3"), 1);
  assert.equal(decimalsFor(7.35, "7.35"), 2);
  assert.equal(decimalsFor(120.0, "120.0"), 0);
  assert.equal(decimalsFor(120.5, "120.5"), 1);
  assert.equal(decimalsFor(1.25, "1.25"), 2);
  assert.equal(decimalsFor(0.04, "0.04"), 2);
  assert.equal(decimalsFor(0.5, "0.5"), 1);
  assert.equal(decimalsFor(null, "unavailable"), 1);
});

test("formatNumber usa coma decimal en español", () => {
  assert.equal(formatNumber(7.3, "es", 1), "7,3");
  assert.equal(formatNumber(0.04, "es", 2), "0,04");
  assert.equal(formatNumber(120, "es", 0), "120");
  assert.equal(formatNumber(7.3, "en", 1), "7.3");
  assert.equal(formatNumber(null, "es", 1), "");
});

test("formatBound y formatRange muestran los límites ideales sin ceros sobrantes", () => {
  assert.equal(formatBound(7.2, "es"), "7,2");
  assert.equal(formatBound(80, "es"), "80");
  assert.equal(formatBound(0.05, "es"), "0,05");
  assert.equal(formatRange(7.2, 7.6, "es"), "7,2 – 7,6");
  assert.equal(formatRange(80, 160, "es"), "80 – 160");
  assert.equal(formatRange(0.05, 0.1, "es"), "0,05 – 0,1");
  assert.equal(formatRange(7.2, 7.6, "en"), "7.2 – 7.6");
  assert.equal(formatRange(null, 7.6, "es"), "");
});

test("formatRelativeTime devuelve tiempos relativos compactos", () => {
  const now = Date.UTC(2026, 11, 29, 12, 0, 0);
  const ago = (ms) => new Date(now - ms);
  const minute = 60000;
  const hour = 3600000;
  const day = 86400000;

  assert.equal(formatRelativeTime(ago(10000), "es", now), "ahora");
  assert.match(formatRelativeTime(ago(5 * minute), "es", now), /^hace 5 min$/);
  assert.match(formatRelativeTime(ago(2 * hour), "es", now), /^hace 2 h$/);
  assert.match(formatRelativeTime(ago(3 * day), "es", now), /^hace 3 d$/);
  assert.match(formatRelativeTime(ago(2 * hour), "en", now), /2 hr\.? ago|2 hours? ago/);
  assert.match(formatRelativeTime(ago(2 * hour), "ca", now), /fa 2 h/);

  // Más de 30 días: fecha corta en lugar de "hace X días".
  const old = formatRelativeTime(ago(45 * day), "es", now);
  assert.ok(old.length > 0);
  assert.equal(old.includes("hace"), false);

  assert.equal(formatRelativeTime(null, "es", now), "");
  assert.equal(formatRelativeTime(new Date("invalid"), "es", now), "");
});

test("formatFullDate devuelve una fecha legible o cadena vacía", () => {
  const date = new Date(Date.UTC(2026, 11, 29, 10, 30, 0));
  assert.ok(formatFullDate(date, "es").length > 5);
  assert.equal(formatFullDate(null, "es"), "");
  assert.equal(formatFullDate(new Date("invalid"), "es"), "");
});
