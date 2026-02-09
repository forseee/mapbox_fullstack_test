import type { Map } from "mapbox-gl"

export const GEOJSON_SOURCE_ID = "geojson"
export const GEOJSON_LAYER_FILL_ID = "geojson-layer-fill"
export const GEOJSON_LAYER_LINE_ID = "geojson-layer-line"

export type GeoJsonLayerOptions = {
  fillColor?: string
  fillOpacity?: number
  lineColor?: string
  lineWidth?: number
}

const defaultOptions: Required<GeoJsonLayerOptions> = {
  fillColor: "#000000",
  fillOpacity: 0.1,
  lineColor: "#000000",
  lineWidth: 2,
}

/**
 * Adds GeoJSON layers to a Mapbox map with animated opacity transitions.
 *
 * Creates both fill and line layers from the same GeoJSON source for visual depth.
 * Uses 600ms opacity transitions for smooth layer appearance. The fill layer animates
 * from 0 to the specified opacity, while the line layer animates to full opacity.
 *
 * @param {Map} map - Mapbox GL map instance. Must have style loaded.
 * @param {GeoJSON.FeatureCollection} data - GeoJSON FeatureCollection to display on the map.
 *   Must contain valid GeoJSON features with geometry and optional properties.
 * @param {GeoJsonLayerOptions} [options={}] - Styling configuration options.
 *   Merged with defaults: fillColor="#000000", fillOpacity=0.1, lineColor="#000000", lineWidth=2.
 * @returns {void}
 *
 * Side effects: Adds GEOJSON_SOURCE_ID source and two layers (GEOJSON_LAYER_FILL_ID, GEOJSON_LAYER_LINE_ID) to the map.
 *   If source/layers already exist, Mapbox will throw errors - ensure to call removeSourceAndLayers first.
 *
 * @example
 * const data = {
 *   type: "FeatureCollection",
 *   features: [{
 *     type: "Feature",
 *     geometry: { type: "Polygon", coordinates: [...] },
 *     properties: { count: 100000 }
 *   }]
 * }
 *
 * // Add with default styling
 * addGeoJsonLayers(map, data)
 *
 * // Add with custom styling
 * addGeoJsonLayers(map, data, {
 *   fillColor: "#FF0000",
 *   fillOpacity: 0.3,
 *   lineColor: "#00FF00",
 *   lineWidth: 3
 * })
 */
export function addGeoJsonLayers(
  map: Map,
  data: GeoJSON.FeatureCollection,
  options: GeoJsonLayerOptions = {}
): void {
  if (!map.isStyleLoaded()) return

  const opts = { ...defaultOptions, ...options }

  map.addSource(GEOJSON_SOURCE_ID, {
    type: "geojson",
    data,
  })

  const transition = { duration: 600 }

  map.addLayer({
    id: GEOJSON_LAYER_FILL_ID,
    source: GEOJSON_SOURCE_ID,
    type: "fill",
    paint: {
      "fill-color": opts.fillColor,
      "fill-opacity": 0,
      "fill-opacity-transition": transition,
    },
  })
  map.setPaintProperty(GEOJSON_LAYER_FILL_ID, "fill-opacity", opts.fillOpacity)

  map.addLayer({
    id: GEOJSON_LAYER_LINE_ID,
    source: GEOJSON_SOURCE_ID,
    type: "line",
    paint: {
      "line-color": opts.lineColor,
      "line-width": opts.lineWidth,
      "line-opacity": 0,
      "line-opacity-transition": transition,
    },
  })
  map.setPaintProperty(GEOJSON_LAYER_LINE_ID, "line-opacity", 1)
}
