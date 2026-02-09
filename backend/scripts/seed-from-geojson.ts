import "dotenv/config";
import fs from "fs";
import path from "path";
import { pool } from "../src/db/client";
import type { Geometry } from "geojson";

const BATCH_SIZE = 200;

interface GeoFeature {
    id: string;
    type: string;
    geometry: Geometry;
    properties?: { count?: number };
}

/**
 * Seeds PostgreSQL database with GeoJSON features from sample-data.json file.
 *
 * Executes a two-phase process: (1) applies database schema from schema.sql to create tables,
 * (2) imports GeoJSON features in batches of 200, converting GeoJSON geometry to PostGIS format
 * using ST_GeomFromGeoJSON. Uses ON CONFLICT DO NOTHING to handle duplicate IDs gracefully.
 * Closes database connection pool on completion or error.
 *
 * @returns {Promise<void>} Resolves when seeding completes successfully.
 *
 * @throws {Error} If schema.sql file cannot be read or executed.
 * @throws {Error} If sample-data.json file cannot be read or parsed.
 * @throws {Error} If database queries fail (connection issues, invalid SQL, PostGIS not enabled).
 *
 * Side effects:
 *   - Reads schema.sql and sample-data.json from filesystem
 *   - Executes SQL to create/update database schema
 *   - Inserts features into sample_features table in batches
 *   - Logs progress to console
 *   - Closes database connection pool
 *
 * @example
 * // Run the seed script
 * ts-node backend/scripts/seed-from-geojson.ts
 */
async function run(): Promise<void> {
    const schemaPath = path.join(__dirname, "..", "src", "db", "schema.sql");
    const schemaSql = fs.readFileSync(schemaPath, "utf8");
    await pool.query(schemaSql);
    console.log("Schema applied.");

    const dataPath = path.join(__dirname, "..", "data", "sample-data.json");
    const raw = fs.readFileSync(dataPath, "utf8");
    const data = JSON.parse(raw) as { features?: GeoFeature[] };
    const features = data.features ?? [];
    if (features.length === 0) {
        console.log("No features to import.");
        await pool.end();
        return;
    }

    let imported = 0;
    for (let i = 0; i < features.length; i += BATCH_SIZE) {
        const batch = features.slice(i, i + BATCH_SIZE);
        const placeholders: string[] = [];
        const params: (string | number)[] = [];
        batch.forEach((f, j) => {
            const base = j * 3;
            placeholders.push(
                `($${base + 1}, $${base + 2}, ST_GeomFromGeoJSON($${base + 3}::json))`
            );
            params.push(
                f.id,
                typeof f.properties?.count === "number" ? f.properties.count : 0,
                JSON.stringify(f.geometry)
            );
        });
        const sql = `INSERT INTO sample_features (id, count, geometry) VALUES ${placeholders.join(", ")} ON CONFLICT (id) DO NOTHING`;
        await pool.query(sql, params);
        imported += batch.length;
        console.log(`Imported ${imported}/${features.length} features.`);
    }

    console.log("Seed done.");
    await pool.end();
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
