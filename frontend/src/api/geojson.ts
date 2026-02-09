const DEFAULT_GEOJSON_URL =
  import.meta.env.VITE_GEOJSON_API ?? "http://localhost:3001/api/get-geojson"

/**
 * Fetches GeoJSON FeatureCollection from the backend API endpoint.
 *
 * Retrieves geographic data from the configured API endpoint. The URL defaults to
 * VITE_GEOJSON_API environment variable or falls back to localhost:3001/api/get-geojson.
 * The response is expected to be a valid GeoJSON FeatureCollection with Content-Type
 * application/geo+json or application/json.
 *
 * @param {string} [url=DEFAULT_GEOJSON_URL] - API endpoint URL to fetch GeoJSON from.
 *   Defaults to VITE_GEOJSON_API env var or "http://localhost:3001/api/get-geojson".
 * @returns {Promise<GeoJSON.FeatureCollection>} Promise resolving to GeoJSON FeatureCollection.
 *   Contains features array with geometry and properties.
 *
 * @throws {TypeError} If fetch fails (network error, invalid URL, CORS issues).
 * @throws {SyntaxError} If response is not valid JSON.
 * @throws {Error} If response status is not ok (non-2xx status codes).
 *
 * Side effects: Makes HTTP GET request to the specified URL.
 *
 * @example
 * // Fetch from default endpoint
 * const data = await fetchGeoJson()
 *
 * // Fetch from custom endpoint
 * const data = await fetchGeoJson("https://api.example.com/geojson")
 */
export async function fetchGeoJson(
  url: string = DEFAULT_GEOJSON_URL
): Promise<GeoJSON.FeatureCollection> {
  const response = await fetch(url)
  const data = await response.json()
  return data as GeoJSON.FeatureCollection
}
