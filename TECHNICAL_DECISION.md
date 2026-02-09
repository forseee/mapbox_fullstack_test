# Technical Decision

For Button 3, I chose vector tiles instead of raw GeoJSON.

The data is geographic and can be quite large, and in Button 3 we need the filter to work fast. That is why I chose vector tiles. The data is already split into small parts (tiles) and processed on the server, so the browser loads only the features that are visible on the map at the current zoom level.

If we used GeoJSON, the browser would have to download the whole dataset first and only then apply the filter. This increases network traffic, uses more memory, and makes the initial map loading slower.

Besides the advantages, this approach also has some drawbacks.
First, we don’t have full access to the original data. Unlike GeoJSON, vector tiles do not allow us to easily go through all features on the client side.
Second, there is an extra preparation step. We need to upload the data and convert it into a tileset.
Finally, this method is not good for frequently changing data. If the data updates very often, rebuilding the tiles can be slower and more expensive than simply updating a GeoJSON source.


I didn’t Zustand use it because the app is very small and the state is simple. React state and hooks were enough, so a global store would add unnecessary complexity.

In a real production map-based app, I would use a state manager for shared UI state like filters, selected features, and layer visibility. I would also like to try MobX, since its reactive model fits well with maps, where store changes should immediately update map filters and highlighted features.