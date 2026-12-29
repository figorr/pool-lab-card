/** Hoja de estilos de la tarjeta Pool Lab Card. */

export const CARD_CSS = `
:host {
  --plc-text: var(--primary-text-color, #1f2937);
  --plc-muted: var(--secondary-text-color, #6b7280);
  --plc-card: var(--ha-card-background, var(--card-background-color, #ffffff));
  --plc-fill: color-mix(in srgb, var(--plc-text) 5%, transparent);
  --plc-fill-strong: color-mix(in srgb, var(--plc-text) 9%, transparent);
  --plc-line: color-mix(in srgb, var(--plc-text) 10%, transparent);
  --plc-accent: #0ea5e9;
  --plc-cyan: #06b6d4;
  --plc-blue: #3b82f6;
  --plc-green: #10b981;
  --plc-amber: #f59e0b;
  --plc-red: #ef4444;
  --plc-grey: #94a3b8;
  display: block;
}
* { box-sizing: border-box; }
ha-icon { display: inline-flex; pointer-events: none; }
button { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }

.card {
  position: relative;
  overflow: hidden;
  padding: 18px;
  color: var(--plc-text);
  background: var(--plc-card);
  border: var(--ha-card-border-width, 1px) solid var(--ha-card-border-color, var(--plc-line));
  border-radius: var(--ha-card-border-radius, 24px);
  box-shadow: var(--ha-card-box-shadow, none);
  container-type: inline-size;
  font-size: 14px;
  line-height: 1.3;
}
.card::before {
  content: "";
  position: absolute;
  top: -130px;
  right: -90px;
  width: 280px;
  height: 240px;
  border-radius: 50%;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--plc-cyan) 22%, transparent), transparent);
  pointer-events: none;
}
.card > * { position: relative; }

/* Cabecera ---------------------------------------------------------------- */
.head { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.brand { display: flex; align-items: center; gap: 11px; min-width: 0; flex: 1 1 auto; }
.logo {
  position: relative;
  display: grid;
  place-items: center;
  flex: none;
  width: 42px;
  height: 42px;
  border-radius: 14px;
  color: #fff;
  background: linear-gradient(135deg, #06b6d4, #0ea5e9 55%, #4f46e5);
  box-shadow: 0 6px 16px color-mix(in srgb, var(--plc-cyan) 35%, transparent);
  --mdc-icon-size: 22px;
}
.titles { min-width: 0; }
.title {
  font-size: 17px;
  font-weight: 700;
  letter-spacing: -0.2px;
  line-height: 1.2;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.subtitle {
  margin-top: 2px;
  font-size: 12px;
  color: var(--plc-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.summary {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  flex: none;
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  --mdc-icon-size: 14px;
}
.summary.tone-ok {
  color: color-mix(in srgb, var(--plc-green) 78%, var(--plc-text));
  background: color-mix(in srgb, var(--plc-green) 14%, transparent);
}
.summary.tone-warn {
  color: color-mix(in srgb, var(--plc-amber) 74%, var(--plc-text));
  background: color-mix(in srgb, var(--plc-amber) 16%, transparent);
}
.summary.tone-muted { color: var(--plc-muted); background: var(--plc-fill); }

/* Rejilla ----------------------------------------------------------------- */
.grid {
  display: grid;
  gap: 10px;
  margin-top: 14px;
  grid-template-columns: repeat(var(--cols, 2), minmax(0, 1fr));
}
.grid.cols-auto { --cols: 2; }
.grid.cols-1 { --cols: 1; }
.grid.cols-2 { --cols: 2; }
.grid.cols-3 { --cols: 3; }
@container (max-width: 330px) {
  .grid.cols-auto { --cols: 1; }
  .grid.cols-3 { --cols: 2; }
}
@container (min-width: 640px) {
  .grid.cols-auto { --cols: 3; }
}

/* Tile -------------------------------------------------------------------- */
.tile {
  --tone: var(--plc-grey);
  display: flex;
  flex-direction: column;
  gap: 7px;
  width: 100%;
  min-width: 0;
  padding: 11px 12px 10px;
  border: 1px solid transparent;
  border-radius: 16px;
  background: var(--plc-fill);
  color: var(--plc-text);
  text-align: left;
  transition: background 0.18s ease, border-color 0.18s ease, transform 0.08s ease;
}
.tile:hover { background: var(--plc-fill-strong); border-color: var(--plc-line); }
.tile:active { transform: scale(0.985); }
.tile:focus-visible { outline: 2px solid color-mix(in srgb, var(--plc-accent) 70%, transparent); outline-offset: 2px; }
.tile.status-ok { --tone: var(--plc-green); }
.tile.status-low, .tile.status-high { --tone: var(--plc-amber); }
.tile.status-unknown, .tile.status-unavailable { --tone: var(--plc-grey); }

.tile-head { display: flex; align-items: center; gap: 7px; min-width: 0; }
.tile-icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 28px;
  height: 28px;
  border-radius: 9px;
  background: color-mix(in srgb, var(--tone) 14%, transparent);
  color: var(--tone);
  --mdc-icon-size: 16px;
}
.tile-name {
  flex: 1;
  min-width: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--plc-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tile-value-row { display: flex; align-items: flex-end; justify-content: space-between; gap: 6px; min-width: 0; }
.tile-value { display: flex; align-items: baseline; gap: 4px; min-width: 0; white-space: nowrap; }
.value { font-size: 26px; font-weight: 700; line-height: 1.05; letter-spacing: -0.6px; }
.tile.status-low .value, .tile.status-high .value {
  color: color-mix(in srgb, var(--plc-amber) 76%, var(--plc-text));
}
.unit { font-size: 12px; font-weight: 600; color: var(--plc-muted); }
.tile.status-unavailable .value { font-size: 20px; font-weight: 600; color: var(--plc-muted); letter-spacing: 0; }

.chip {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  flex: none;
  padding: 3px 7px;
  border-radius: 999px;
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
  color: var(--tone);
  background: color-mix(in srgb, var(--tone) 14%, transparent);
  --mdc-icon-size: 12px;
}

/* Barra de rango ideal */
.bar { display: block; padding: 3px 0 1px; }
.bar-track {
  position: relative;
  display: block;
  height: 8px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--plc-text) 9%, transparent);
}
.bar-zone {
  position: absolute;
  top: 0;
  bottom: 0;
  border-radius: 999px;
  background: color-mix(in srgb, var(--plc-green) 26%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--plc-green) 32%, transparent);
}
.bar-marker {
  position: absolute;
  top: 50%;
  width: 13px;
  height: 13px;
  margin-left: -6.5px;
  transform: translateY(-50%);
  border-radius: 50%;
  background: var(--tone);
  box-shadow: 0 0 0 2.5px var(--plc-card), 0 2px 5px rgba(0, 0, 0, 0.28);
}

.tile-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 2px 6px;
  min-width: 0;
  min-height: 14px;
  font-size: 10.5px;
  color: var(--plc-muted);
}
.ideal { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.when { display: inline-flex; align-items: center; gap: 3px; flex: none; white-space: nowrap; --mdc-icon-size: 11px; }

/* Estado vacío ------------------------------------------------------------ */
.empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 22px 12px 10px;
  text-align: center;
  color: var(--plc-muted);
  font-size: 13px;
  line-height: 1.45;
}
.empty ha-icon { --mdc-icon-size: 30px; color: var(--plc-grey); }

@container (max-width: 340px) {
  .value { font-size: 23px; }
  .tile { padding: 10px 10px 9px; }
}
@container (max-width: 380px) {
  .head { flex-wrap: wrap; row-gap: 8px; }
  .brand { flex-basis: 100%; }
}
`;
