# Pool Lab Card

Tarjeta personalizada de Home Assistant para visualizar las mediciones de calidad del agua de Pool Lab (pH, cloro libre, cloro total, cloro combinado, alcalinidad, ácido cianúrico y fosfatos) en una sola tarjeta moderna, con el rango ideal de cada parámetro.

![Pool Lab Card](docs/preview-light.png)

## Lo más destacado

- **Los 7 parámetros de Pool Lab** en una rejilla de *tiles* con valor, unidad y estado (`Óptimo`, `Bajo`, `Alto`, `Sin rango`, `Sin datos`).
- **Barra de rango ideal** en cada tile: zona ideal en verde y marcador con la posición del valor actual.
- **Detección automática de sensores** de la integración `poollab` (atributo `parameter` y registro de entidades), con overrides por YAML o desde el editor.
- **Cabecera con resumen global**: «Todo en rango», «N fuera de rango» o «Sin datos», y última medición.
- **Interacción nativa**: al pulsar un tile se abre el diálogo de detalles de Home Assistant de esa entidad.
- **Diseño responsive** con *container queries* y columnas configurables (1, 2, 3 o automático).
- **Tema claro y oscuro**, idiomas español, inglés y catalán (automático desde Home Assistant).
- **Editor visual** con grupos plegables, selector de entidades y contador de sensores detectados.
- **Sin dependencias externas** en tiempo de ejecución: un único archivo JavaScript.

## Configuración mínima

```yaml
type: custom:pool-lab-card
```

Consulta el [README](README.md) para la instalación, todas las opciones y ejemplos.
