# Pool Lab Card

Tarjeta personalizada de Home Assistant para **visualizar las mediciones de calidad del agua de [Pool Lab](https://github.com/dala318/python_poollab)** (pH, cloro libre, cloro total, cloro combinado, alcalinidad, ácido cianúrico y fosfatos) en una sola tarjeta moderna, con el rango ideal de cada parámetro.

- Elemento personalizado: `pool-lab-card`
- Un único bundle: `dist/pool-lab-card.js` (incluye la tarjeta, el editor visual y los estilos; los iconos son MDI estándar de Home Assistant)
- Sin dependencias externas en tiempo de ejecución (no requiere Lit ni tarjetas auxiliares)
- Idiomas: español, inglés y catalán (detección automática desde Home Assistant)
- Solo lectura: la integración de Pool Lab no expone servicios; la tarjeta se limita a mostrar los sensores

| Claro | Oscuro |
| --- | --- |
| ![Vista clara](docs/preview-light.png) | ![Vista oscura](docs/preview-dark.png) |

| Varios parámetros a corregir | Todo en rango |
| --- | --- |
| ![Varios parámetros fuera de rango](docs/preview-alert.png) | ![Todo en rango](docs/preview-ok.png) |

| Estrecho (340 px) | 3 columnas |
| --- | --- |
| ![Vista estrecha](docs/preview-narrow.png) | ![Tres columnas](docs/preview-columns.png) |

| Editor visual | Inglés | Catalán (sin datos) | Sin sensores |
| --- | --- | --- | --- |
| ![Editor visual](docs/preview-editor.png) | ![Inglés](docs/preview-en.png) | ![Catalán](docs/preview-ca.png) | ![Sin sensores](docs/preview-empty.png) |

## Características

- **Los 7 parámetros de Pool Lab** en una rejilla compacta de *tiles*: pH, cloro libre, cloro total, cloro combinado, alcalinidad, ácido cianúrico y fosfatos.
- **Detección automática de sensores**: localiza en Home Assistant los sensores de la integración `poollab` por su atributo `parameter` y, si hay registro de entidades, comprueba que la plataforma sea `poollab` para no confundirlos con sensores de otras integraciones. Si algún sensor no se detecta, se puede indicar su `entity_id` en `entities:` desde YAML o desde el editor. Como último recurso usa los nombres de entidad habituales (`sensor.piscina_ph`, `sensor.piscina_cloro`, etc.).
- **Tile con barra de rango ideal**: cada parámetro muestra su valor con la unidad del sensor, una insignia de estado (`Óptimo`, `Bajo`, `Alto`, `Sin rango` o `Sin datos`), una barra con la zona ideal en verde y un marcador con la posición del valor actual, el rango ideal (`Ideal 7,2 – 7,6`) y el tiempo relativo desde la medición (`hace 2 h`).
- **Clasificación por rangos**: usa `ideal_low` e `ideal_high` del sensor (un valor en el límite se considera dentro de rango). Si el sensor no publica límites numéricos, recurre a `ideal_status`.
- **Cabecera con resumen global**: «Todo en rango», «N fuera de rango» o «Sin datos», y la fecha de la medición más reciente entre los sensores visibles.
- **Interacción nativa**: al pulsar sobre un tile se abre el diálogo de detalles de Home Assistant (`hass-more-info`) de esa entidad, con su historial.
- **Diseño responsive** con *container queries*: se adapta al ancho real de la tarjeta (no al de la ventana), desde ~300 px hasta paneles anchos, con 1, 2 o 3 columnas configurables o automáticas.
- **Tema claro y oscuro** usando las variables de Home Assistant (`--primary-text-color`, `--ha-card-background`, `--secondary-text-color`, etc.).
- **Tiempos relativos vivos**: se refrescan cada 30 s sin reconstruir la tarjeta si no cambia ningún dato.
- **Editor visual** con grupos plegables: idioma, título, icono, columnas, mostrar barra de rango, mostrar fecha de medición, sensores visibles y selector de entidades por parámetro con ayuda de la entidad detectada y contador de sensores encontrados.
- **Accesibilidad**: cada tile es un botón con etiqueta ARIA descriptiva y foco visible.
- **Tolerancia a datos ausentes**: los sensores `unknown` o `unavailable` se muestran como «Sin datos» sin romper el resto de la tarjeta; si no hay ningún sensor visible se muestra un aviso claro.

## Instalación

### HACS (repositorio personalizado)

1. En Home Assistant, abre **HACS → ⋮ → Repositorios personalizados**.
2. Añade `https://github.com/figorr/pool-lab-card` como **Lovelace** (Panel / Dashboard).
3. Busca **Pool Lab Card**, instálala y recarga la interfaz.
4. Añade la tarjeta a tu panel (HACS registra el recurso automáticamente).

### Manual

1. Copia `dist/pool-lab-card.js` (generado con `npm run build` o incluido en la release) a `/config/www/pool-lab-card/`:

   ```text
   \\homeassistant\config\www\pool-lab-card\pool-lab-card.js
   ```

2. En **Ajustes → Paneles → ⋮ → Recursos**, añade:
   - URL: `/local/pool-lab-card/pool-lab-card.js?v=1`
   - Tipo: **JavaScript moderno (módulo)**
3. Recarga la interfaz (Ctrl/Cmd + Mayús + R).
4. Añade la tarjeta con `type: custom:pool-lab-card`.

> Al actualizar el archivo manualmente, incrementa el parámetro de caché (`?v=2`, `?v=3`, etc.) para forzar la recarga.

## Uso

Configuración mínima (detecta automáticamente los sensores de Pool Lab y muestra los 7 parámetros):

```yaml
type: custom:pool-lab-card
```

Ejemplo completo:

```yaml
type: custom:pool-lab-card
title: Piscina
icon: mdi:pool
language: auto        # auto | es | en | ca
columns: auto         # auto | 1 | 2 | 3
show_range: true      # barra de rango ideal
show_measured: true   # tiempo relativo de la última medición
sensors:              # sensores visibles (opcional; por defecto los 7)
  - ph
  - cloro_libre
  - cloro_total
  - cloro_combinado
  - alcalinidad
  - acido_cianurico
  - fosfatos
entities:             # overrides opcionales; vacío = detección automática
  ph: sensor.piscina_ph
  cloro_libre: sensor.piscina_cloro
  cloro_total: sensor.piscina_cloro_total
  cloro_combinado: sensor.piscina_cloro_combinado
  alcalinidad: sensor.piscina_alcalinidad
  acido_cianurico: sensor.piscina_acido_cianurico
  fosfatos: sensor.piscina_fosfatos
```

En `examples/dashboard.yaml` hay ejemplos listos para copiar (tarjeta completa, versión compacta y configuración con overrides).

### Opciones YAML

| Opción | Tipo | Por defecto | Descripción |
| --- | --- | --- | --- |
| `title` | string | `Pool Lab` | Título de la cabecera. |
| `icon` | string | `mdi:pool` | Icono de la cabecera. |
| `language` | string | `auto` | Idioma de la tarjeta: `auto` (sigue el de Home Assistant), `es`, `en` o `ca`. |
| `columns` | string / número | `auto` | Columnas de la rejilla: `auto`, `1`, `2` o `3`. Con `auto` usa 2 columnas por defecto, 1 en tarjetas estrechas (≤ 330 px) y 3 en tarjetas anchas (≥ 640 px). |
| `show_range` | boolean | `true` | Muestra la barra de rango ideal de cada tile. |
| `show_measured` | boolean | `true` | Muestra el tiempo relativo de la medición en cada tile y en la cabecera. |
| `sensors` | lista | los 7 | Claves de los sensores visibles. El orden de visualización es siempre el canónico: `ph`, `cloro_libre`, `cloro_total`, `cloro_combinado`, `alcalinidad`, `acido_cianurico`, `fosfatos`. |
| `entities` | objeto | `{}` | Mapa `clave → entity_id` para forzar una entidad concreta. Si se omite una clave (o se deja vacía), se usa la detección automática. |

### Sensores y claves

| Clave | Parámetro Pool Lab (`parameter`) | Entidad por defecto |
| --- | --- | --- |
| `ph` | `PL pH` | `sensor.piscina_ph` |
| `cloro_libre` | `PL Chlorine Free` | `sensor.piscina_cloro` |
| `cloro_total` | `PL Chlorine Total` | `sensor.piscina_cloro_total` |
| `cloro_combinado` | `PL Chlorine Combined` | `sensor.piscina_cloro_combinado` |
| `alcalinidad` | `PL Alkalinity` / `PL T-Alka` | `sensor.piscina_alcalinidad` |
| `acido_cianurico` | `PL Cyanuric Acid` | `sensor.piscina_acido_cianurico` |
| `fosfatos` | `PL Phosphate` | `sensor.piscina_fosfatos` |

La detección automática también reconoce los nombres en español (`cloro libre`, `cloro total`, `alcalinidad`, etc.) y las variantes en inglés (`Free Chlorine`, `Total Chlorine`, `Phosphates`…). Si hay varios sensores del mismo parámetro, se prefiere el `entity_id` por defecto.

### Cómo se calculan los estados

- **Óptimo / Bajo / Alto**: si el sensor publica `ideal_low` e `ideal_high` numéricos, el valor se compara con esos límites (inclusive). Si no los publica, se interpreta `ideal_status` (`Ok`, `Low`, `High`, `Bajo`, `Alto`, etc.).
- **Sin rango**: hay valor numérico pero no se puede determinar el rango ideal.
- **Sin datos**: el estado de la entidad es `unknown`, `unavailable` o no es numérico.
- **Resumen de la cabecera**: si algún parámetro visible está fuera de rango muestra «N fuera de rango»; si no y hay alguno dentro de rango, «Todo en rango»; si no hay datos, «Sin datos».
- **Barra de rango**: el dominio de la barra se amplía un 60 % del ancho del rango ideal a cada lado (el tramo ideal ocupa el centro, aproximadamente del 27 % al 73 %), y el marcador se limita a los extremos visibles para que nunca se salga de la barra.

## Editor visual

Desde el editor de la tarjeta (icono del lápiz) se puede configurar todo sin tocar YAML:

- **General**: idioma de la tarjeta (`Automático`, Español, English, Català), título e icono (selector de iconos de Home Assistant).
- **Apariencia**: columnas, mostrar barra de rango ideal y mostrar fecha de la última medición.
- **Sensores visibles**: casilla por parámetro.
- **Entidades**: selector de entidad (dominio `sensor`) por parámetro. Cada campo muestra como ayuda la entidad detectada automáticamente o, si no se encuentra, la entidad por defecto que se usaría. Deja el campo vacío para mantener la detección automática.
- Al pie se indica cuántos sensores de Pool Lab se han detectado (`7 de 7 sensores de Pool Lab detectados.`).

## Desarrollo

Requisitos: Node.js 22+.

```bash
npm install
npm run icons     # (opcional) regenera dev/icons.json con los SVG de MDI desde jsDelivr
npm run build     # genera dist/pool-lab-card.js
npm run lint      # ESLint sobre src/ y tests/
npm test          # tests con node --test
npm run dev       # servidor de previsualización en http://127.0.0.1:8765/dev/
```

El servidor de desarrollo sirve un banco de pruebas (`dev/`) que simula `hass`, `<ha-icon>`, `<ha-form>` y los sensores de Pool Lab. Parámetros de la URL:

- `scenario`: `mixto` (por defecto), `ok`, `bajo`, `sin-datos`, `sin-sensores`.
- `theme`: `light` o `dark`.
- `lang`: `es`, `en` o `ca`.
- `w`: ancho de la tarjeta en píxeles (para probar las *container queries*).
- `editor=1`: muestra el editor visual.
- `config`: objeto JSON con la configuración de la tarjeta (por ejemplo `config={"columns":3}`).

Ejemplos:

```text
http://127.0.0.1:8765/dev/?scenario=mixto&theme=light&lang=es
http://127.0.0.1:8765/dev/?scenario=bajo&theme=dark&lang=en
http://127.0.0.1:8765/dev/?editor=1
```

### Estructura

```text
src/
  pool-lab-card.js          Elemento pool-lab-card (modelo, render, eventos)
  pool-lab-card-editor.js   Editor visual con ha-form
  entities.js               Definición de sensores, detección y resolución de entidades
  logic.js                  Clasificación, geometría de la barra y resumen global
  format.js                 Formato de números, fechas relativas y escape HTML
  config.js                 Resolución y normalización de la configuración
  translations.js           Carga de traducciones y helper t()
  translations/             es.json, en.json, ca.json
  styles.js                 CSS de la tarjeta
  constants.js              Constantes (tag, versión, valores por defecto)
tests/                      Tests unitarios con node --test
dev/                        Banco de pruebas (harness) sin dependencias
scripts/                    Servidor dev, descarga de iconos y actualización de versión
docs/                       Capturas usadas en el README
examples/                   Ejemplos de configuración YAML
```

## Limitaciones conocidas

- La tarjeta es solo de visualización: no modifica rangos ideales ni llama a servicios de Pool Lab.
- Los rangos ideales y el estado provienen de la integración de Pool Lab; la tarjeta no los recalcula ni los corrige.
- El idioma `auto` sigue `hass.language`; si el idioma de Home Assistant no es `es`, `en` o `ca`, la tarjeta usa inglés.

## Licencia

MIT © 2026 figorr
