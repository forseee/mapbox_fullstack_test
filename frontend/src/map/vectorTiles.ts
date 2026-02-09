import { ExpressionSpecification } from "mapbox-gl"

export const VECTOR_SOURCE_ID = "vector-source"
export const VECTOR_LAYER_FILL_ID = "vector-layer-fill"
export const VECTOR_LAYER_LINE_ID = "vector-layer-line"

export type VectorTilesOptions = {
  url?: string
  sourceLayer?: string
  fillColor?: string
  fillOpacity?: number
  lineColor?: string
  lineWidth?: number
}

const defaults: Required<VectorTilesOptions> = {
  url: "mapbox://forse.sample_data",
  sourceLayer: "sample-data.json",
  fillColor: "#FFA500",
  fillOpacity: 0.4,
  lineColor: "#FFA500",
  lineWidth: 2,
}

/**
 * Adds vector tile layers to a Mapbox map with optional filtering and styling.
 *
 * Creates both fill and line layers from the same vector source for visual depth.
 * Uses opacity transitions (600ms) for smooth layer appearance. The fill layer starts
 * at opacity 0 and animates to the specified opacity, while the line layer animates to full opacity.
 *
 * @param {mapboxgl.Map} map - Mapbox GL map instance. Must have style loaded.
 * @param {ExpressionSpecification} [filter] - Optional Mapbox GL expression filter to apply to both layers.
 *   Example: [">", ["get", "count"], 200000] filters features where count > 200000.
 * @param {VectorTilesOptions} [options={}] - Styling and source configuration options.
 *   Merged with defaults: url="mapbox://forse.sample_data", sourceLayer="sample-data.json",
 *   fillColor="#FFA500", fillOpacity=0.4, lineColor="#FFA500", lineWidth=2.
 * @returns {void}
 *
 * Side effects: Adds VECTOR_SOURCE_ID source and two layers (VECTOR_LAYER_FILL_ID, VECTOR_LAYER_LINE_ID) to the map.
 *   If source/layers already exist, Mapbox will throw errors - ensure to call removeSourceAndLayers first.
 *
 * @example
 * // Add vector tiles with default styling
 * addVectorTilesLayer(map)
 *
 * // Add with custom colors
 * addVectorTilesLayer(map, undefined, {
 *   fillColor: "#FF0000",
 *   fillOpacity: 0.5,
 *   lineColor: "#000000"
 * })
 *
 * // Add with filter
 * const filter = [">", ["get", "count"], 200000]
 * addVectorTilesLayer(map, filter)
 */
export function addVectorTilesLayer(
  map: mapboxgl.Map,
  filter?: ExpressionSpecification,
  options: VectorTilesOptions = {}
): void {
  if (!map.isStyleLoaded()) return

  const opts = { ...defaults, ...options }

  map.addSource(VECTOR_SOURCE_ID, {
    type: "vector",
    url: opts.url,
  })

  const transition = { duration: 600 }

  map.addLayer({
    id: VECTOR_LAYER_FILL_ID,
    source: VECTOR_SOURCE_ID,
    "source-layer": opts.sourceLayer,
    type: "fill",
    ...(filter ? { filter } : {}),
    paint: {
      "fill-color": opts.fillColor,
      "fill-opacity": 0,
      "fill-opacity-transition": transition,
    },
  })
  map.setPaintProperty(VECTOR_LAYER_FILL_ID, "fill-opacity", opts.fillOpacity)

  map.addLayer({
    id: VECTOR_LAYER_LINE_ID,
    source: VECTOR_SOURCE_ID,
    "source-layer": opts.sourceLayer,
    type: "line",
    ...(filter ? { filter } : {}),
    paint: {
      "line-color": opts.lineColor,
      "line-width": opts.lineWidth,
      "line-opacity": 0,
      "line-opacity-transition": transition,
    },
  })
  map.setPaintProperty(VECTOR_LAYER_LINE_ID, "line-opacity", 1)
}
