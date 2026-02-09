import { useRef, useEffect } from "react"
import mapboxgl from "mapbox-gl"

import "./App.css"
import MapToolbar from "./components/MapToolbar"
import { useMapLayerActions } from "./hooks/useMapLayerActions"
import "mapbox-gl/dist/mapbox-gl.css"

function App() {
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const mapContainerRef = useRef<HTMLDivElement | null>(null)
  const { handleLoadGeoJSON, handleLoadVectorTiles, handleFilterData } =
    useMapLayerActions(mapRef)

  useEffect(() => {
    if (!mapContainerRef.current) return

    mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_ACCESS_TOKEN
    mapRef.current = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [-71.05953, 42.3629],
      zoom: 13,
    })

    return () => {
      mapRef.current?.remove()
    }
  }, [])

  return (
    <>
      <div id="map-container" ref={mapContainerRef} />
      <MapToolbar
        actions={[
          { label: "Load from Server", onClick: handleLoadGeoJSON },
          { label: "Load Vector Tiles", onClick: handleLoadVectorTiles },
          { label: "Filter Data (Count > 200k)", onClick: handleFilterData },
        ]}
      />
    </>
  )
}

export default App
