import type { Map } from "mapbox-gl"

/**
 * Safely removes a Mapbox source and all associated layers from the map.
 *
 * Prevents errors by checking if style is loaded and verifying layer/source existence before removal.
 * Removes layers first (in reverse dependency order) before removing the source, as Mapbox requires
 * all dependent layers to be removed before a source can be deleted.
 *
 * @param {Map} map - Mapbox GL map instance. Must have style loaded for operation to proceed.
 * @param {string} sourceId - ID of the source to remove. All layers referencing this source will also be removed.
 * @returns {void}
 *
 * Side effects: Mutates map state by removing layers and source. No-op if style is not loaded or source doesn't exist.
 *
 * @example
 * // Remove GeoJSON source and its layers
 * removeSourceAndLayers(map, GEOJSON_SOURCE_ID)
 *
 * // Remove vector tiles source and its layers
 * removeSourceAndLayers(map, VECTOR_SOURCE_ID)
 */
export function removeSourceAndLayers(map: Map, sourceId: string): void {
  if (!map.isStyleLoaded()) return

  const style = map.getStyle()
  const layerIds = style.layers
    .filter((layer) => "source" in layer && layer.source === sourceId)
    .map((layer) => layer.id)

  for (const id of layerIds) {
    if (map.getLayer(id)) map.removeLayer(id)
  }

  if (map.getSource(sourceId)) {
    map.removeSource(sourceId)
  }
}
