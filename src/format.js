/** Utilidades de formato (números, fechas relativas, HTML). */

const LOCALES = { es: "es-ES", en: "en-GB", ca: "ca-ES" };

export function localeFor(lang) {
  return LOCALES[lang] || LOCALES.es;
}

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

/** Convierte un valor (string, número o ISO) en Date; null si no es válido. */
export function parseDate(value) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value === "number" && Number.isFinite(value)) {
    // Segundos o milisegundos epoch.
    const ms = value < 1e12 ? value * 1000 : value;
    const date = new Date(ms);
    return Number.isNaN(date.getTime()) ? null : date;
  }
  if (typeof value !== "string" || !value.trim()) return null;
  const date = new Date(value.trim());
  return Number.isNaN(date.getTime()) ? null : date;
}

function decimalsOf(raw) {
  const match = /^-?\d+(?:[.,](\d+))?$/.exec(String(raw ?? "").trim());
  return match && match[1] ? match[1].length : 0;
}

/**
 * Número de decimales con los que mostrar el valor de un sensor:
 * conserva los decimales del estado original sin arrastrar ceros raros.
 */
export function decimalsFor(value, rawState) {
  if (value === null || !Number.isFinite(value)) return 1;
  const abs = Math.abs(value);
  const rawDec = decimalsOf(rawState);
  if (abs >= 10) return Number.isInteger(value) ? 0 : Math.min(Math.max(rawDec, 1), 1);
  if (abs >= 1) return Math.min(Math.max(rawDec, 1), 2);
  return Math.min(Math.max(rawDec, 1), 3);
}

/** Formatea un número con la configuración regional del idioma. */
export function formatNumber(value, lang, decimals) {
  if (value === null || !Number.isFinite(value)) return "";
  try {
    return new Intl.NumberFormat(localeFor(lang), {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(value);
  } catch {
    return value.toFixed(decimals).replace(".", ",");
  }
}

/** Formatea un límite ideal (máx. 2 decimales, sin ceros sobrantes). */
export function formatBound(value, lang) {
  if (value === null || !Number.isFinite(value)) return "";
  const decimals = Math.abs(value) >= 10 ? 1 : 2;
  try {
    return new Intl.NumberFormat(localeFor(lang), { maximumFractionDigits: decimals }).format(value);
  } catch {
    return String(value);
  }
}

/** "7,2 – 7,6" a partir de los límites ideales. */
export function formatRange(low, high, lang) {
  if (low === null || high === null) return "";
  return `${formatBound(low, lang)} – ${formatBound(high, lang)}`;
}

/**
 * Tiempo relativo compacto ("hace 2 h", "2 hr. ago", "fa 2 h").
 * Para fechas de más de 30 días devuelve la fecha corta.
 */
export function formatRelativeTime(date, lang, now = Date.now()) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  const diff = date.getTime() - now;
  const abs = Math.abs(diff);
  let rtf;
  try {
    rtf = new Intl.RelativeTimeFormat(localeFor(lang), { numeric: "auto", style: "short" });
  } catch {
    rtf = null;
  }
  if (!rtf) return date.toLocaleString();

  if (abs < 60000) return rtf.format(0, "second");
  if (abs < 3600000) return rtf.format(Math.round(diff / 60000), "minute");
  if (abs < 86400000) return rtf.format(Math.round(diff / 3600000), "hour");
  if (abs < 30 * 86400000) return rtf.format(Math.round(diff / 86400000), "day");
  try {
    return new Intl.DateTimeFormat(localeFor(lang), { day: "numeric", month: "short" }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

/** Fecha y hora completas para el atributo title/tooltip. */
export function formatFullDate(date, lang) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return "";
  try {
    return new Intl.DateTimeFormat(localeFor(lang), { dateStyle: "medium", timeStyle: "short" }).format(date);
  } catch {
    return date.toLocaleString();
  }
}
