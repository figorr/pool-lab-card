import en from "./translations/en.json";
import es from "./translations/es.json";
import ca from "./translations/ca.json";

const TRANSLATIONS = { en, es, ca };

/**
 * Idioma efectivo de la tarjeta.
 * `override` sale de la configuración ("auto" sigue el idioma de Home Assistant).
 */
export function resolveLanguage(hass, override) {
  const raw =
    override && override !== "auto"
      ? override
      : hass?.language || hass?.locale?.language || "en";
  const base = String(raw).toLowerCase().split(/[-_]/)[0];
  return TRANSLATIONS[base] ? base : "en";
}

/** Traduce `key` al idioma `lang` sustituyendo los marcadores `{nombre}`. */
export function t(lang, key, vars) {
  const map = TRANSLATIONS[lang] || TRANSLATIONS.en;
  let text = map[key] ?? TRANSLATIONS.en[key] ?? key;
  if (vars) {
    for (const [name, value] of Object.entries(vars)) {
      text = text.replaceAll(`{${name}}`, String(value));
    }
  }
  return text;
}
