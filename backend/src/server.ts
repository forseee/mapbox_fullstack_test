import "dotenv/config";
import express from "express";
import cors from "cors";
import type { FeatureCollection, Feature, Geometry } from "geojson";
import { pool } from "./db/client";

const app = express();
const port = process.env.PORT || 3001;
app.use(cors());

app.get("/api/get-geojson", async (req, res) => {
    try {
        const result = await pool.query<{
            id: string;
            count: number;
            geometry: Geometry;
        }>(
            "SELECT id, count, ST_AsGeoJSON(geometry)::json AS geometry FROM sample_features"
        );

        const features: Feature[] = result.rows.map((row: { id: string; count: number; geometry: Geometry }) => ({
            type: "Feature",
            id: row.id,
            geometry: row.geometry,
            properties: { count: row.count },
        }));
        const fc: FeatureCollection = {
            type: "FeatureCollection",
            features,
        };
        res.setHeader("Content-Type", "application/geo+json; charset=utf-8");
        return res.status(200).json(fc);
    } catch (err) {
        const error = err as Error;
        return res.status(500).json({
            error: "Failed to build GeoJSON",
            message: error.message ?? String(err),
        });
    }
});

app.listen(port, () => {
    console.log(`Backend running on http://localhost:${port}`);
});
