import { type RefObject } from "react"
import type { ExpressionSpecification } from "mapbox-gl"
import { fetchGeoJson } from "../api"
import {
  addVectorTilesLayer,
  addGeoJsonLayers,
  removeSourceAndLayers,
  GEOJSON_SOURCE_ID,
  VECTOR_SOURCE_ID,
} from "../map"

/**
 * Custom hook that provides map layer management actions for switching between GeoJSON and Vector Tiles sources.
 *
 * Manages layer lifecycle by clearing existing layers before adding new ones to prevent conflicts.
 * All actions safely handle cases where the map reference is null or the map style is not loaded.
 *
 * @param {RefObject<mapboxgl.Map | null>} mapRef - React ref containing the Mapbox GL map instance. Must be initialized before use.
 * @returns {Object} Object containing three handler functions:
 *   - handleLoadGeoJSON: Async function to load GeoJSON data from backend API
 *   - handleLoadVectorTiles: Function to load vector tiles from Mapbox
 *   - handleFilterData: Function to load filtered vector tiles (count > 200k)
 *
 * @throws {Error} fetchGeoJson may throw network errors if backend is unavailable
 *
 * Side effects: Mutates map state by removing and adding sources/layers. Clears both GEOJSON_SOURCE_ID and VECTOR_SOURCE_ID before adding new layers.
 *
 * @example
 * const mapRef = useRef<mapboxgl.Map | null>(null)
 * const { handleLoadGeoJSON, handleLoadVectorTiles, handleFilterData } = useMapLayerActions(mapRef)
 * 
 * // Load GeoJSON from server
 * await handleLoadGeoJSON()
 * 
 * // Switch to vector tiles
 * handleLoadVectorTiles()
 * 
 * // Apply filter to vector tiles
 * handleFilterData()
 */
export function useMapLayerActions(mapRef: RefObject<mapboxgl.Map | null>) {
  /**
   * Clears all existing tile layers (both GeoJSON and Vector) from the map.
   * 
   * @param {mapboxgl.Map} map - Mapbox map instance
   */
  const clearTilesLayers = (map: mapboxgl.Map) => {
    removeSourceAndLayers(map, GEOJSON_SOURCE_ID)
    removeSourceAndLayers(map, VECTOR_SOURCE_ID)
  }

  /**
   * Loads GeoJSON data from backend API and displays it on the map.
   * 
   * Fetches GeoJSON FeatureCollection from the configured API endpoint,
   * clears existing layers, and adds new GeoJSON layers with default styling.
   * 
   * @returns {Promise<void>} Resolves when layers are added, rejects on network errors
   * 
   * Side effects: Clears existing layers, fetches data from API, adds new GeoJSON source and layers to map
   */
  const handleLoadGeoJSON = async () => {
    const map = mapRef.current
    if (!map) return

    clearTilesLayers(map)

    // Simple fetch from backend. In production i would use a proper API client
    // like tanstack query or react-query for caching and error handling
    const data = await fetchGeoJson()
    addGeoJsonLayers(map, data)
  }

  /**
   * Loads vector tiles from Mapbox and displays them on the map.
   * 
   * Uses the configured Mapbox tileset source. Clears existing layers before adding.
   * 
   * Side effects: Clears existing layers, adds vector tiles source and layers to map
   */
  const handleLoadVectorTiles = () => {
    const map = mapRef.current
    if (!map) return

    clearTilesLayers(map)
    addVectorTilesLayer(map)
  }

  /**
   * Loads filtered vector tiles showing only features with count > 200000.
   * 
   * Applies a Mapbox GL expression filter to show only features where the "count" property exceeds 200k.
   * 
   * Side effects: Clears existing layers, adds filtered vector tiles source and layers to map
   */
  const handleFilterData = () => {
    const map = mapRef.current
    if (!map) return

    const filter: ExpressionSpecification = [">", ["get", "count"], 200000]
    clearTilesLayers(map)
    addVectorTilesLayer(map, filter)
  }

  return {
    handleLoadGeoJSON,
    handleLoadVectorTiles,
    handleFilterData,
  }
}
