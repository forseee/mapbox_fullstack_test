import "dotenv/config";
import { readFile } from "node:fs/promises";
import { basename } from "node:path";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";

type MapboxCredentials = {
    accessKeyId: string;
    secretAccessKey: string;
    sessionToken: string;
    bucket: string;
    key: string;
    url: string;
};

type MapboxUploadStatus = {
    id: string;
    complete: boolean;
    error?: string;
    tileset?: string;
    progress?: number;
};

/**
 * Retrieves required environment variable or throws error if missing.
 *
 * Validates that a critical environment variable is set before proceeding.
 * Used for configuration values that must be present for the script to function.
 *
 * @param {string} name - Environment variable name to retrieve.
 * @returns {string} Environment variable value (never empty or undefined).
 *
 * @throws {Error} If environment variable is undefined or empty.
 *   Error message: "Missing env var: {name}"
 *
 * Side effects: None (reads from process.env).
 *
 * @example
 * const token = mustEnv("MAPBOX_TOKEN")
 * // Throws if MAPBOX_TOKEN is not set
 */
function mustEnv(name: string): string {
    const v = process.env[name];
    if (!v) throw new Error(`Missing env var: ${name}`);
    return v;
}

/**
 * Normalizes various JSON formats into a valid GeoJSON FeatureCollection.
 *
 * Handles three input formats: standard FeatureCollection, object with features array,
 * or direct array of features. This allows flexibility when reading GeoJSON files that
 * may be formatted differently. Validates that the result is a proper FeatureCollection.
 *
 * @param {any} json - Input JSON that may be FeatureCollection, {features: Feature[]}, or Feature[].
 * @returns {FeatureCollection} Valid GeoJSON FeatureCollection conforming to RFC 7946.
 *
 * @throws {Error} If input cannot be converted to FeatureCollection format.
 *   Error message: "sample-data.json must be FeatureCollection, {features: []}, or array of features"
 *
 * Side effects: None (pure function).
 *
 * @example
 * // Standard FeatureCollection
 * toFeatureCollection({ type: "FeatureCollection", features: [...] })
 *
 * // Object with features array
 * toFeatureCollection({ features: [...] })
 *
 * // Direct array
 * toFeatureCollection([{ type: "Feature", ... }])
 */
function toFeatureCollection(json: any) {
    if (json?.type === "FeatureCollection" && Array.isArray(json?.features)) return json;

    if (Array.isArray(json?.features)) {
        return { type: "FeatureCollection", features: json.features };
    }

    if (Array.isArray(json)) {
        return { type: "FeatureCollection", features: json };
    }

    throw new Error("sample-data.json must be FeatureCollection, {features: []}, or array of features");
}

/**
 * Wrapper around fetch that handles Mapbox API errors with helpful messages.
 *
 * Makes HTTP requests to Mapbox API endpoints and provides enhanced error messages
 * for common failure scenarios, particularly 404 errors related to upload status polling
 * which may indicate missing token scopes.
 *
 * @param {string} url - Mapbox API endpoint URL. Should include access_token query parameter.
 * @param {RequestInit} [init] - Optional fetch options (method, headers, body, etc.).
 * @returns {Promise<T>} Promise resolving to parsed JSON response typed as T.
 *
 * @throws {Error} If HTTP response status is not ok (non-2xx). Error message includes status code,
 *   status text, response body, and helpful hints for 404 errors on upload endpoints.
 *
 * Side effects: Makes HTTP request to Mapbox API.
 *
 * @example
 * const credentials = await mapboxFetch<MapboxCredentials>(url, { method: "POST" })
 * const status = await mapboxFetch<MapboxUploadStatus>(statusUrl)
 */
async function mapboxFetch<T>(url: string, init?: RequestInit): Promise<T> {
    const res = await fetch(url, init);
    if (!res.ok) {
        const text = await res.text().catch(() => "");
        let msg = `HTTP ${res.status} ${res.statusText}: ${text}`;
        if (res.status === 404 && url.includes("/uploads/v1/") && url.includes("?access_token=")) {
            const statusUrl = url.replace(/\?access_token=.*$/, "");
            msg += `\n(Status URL: ${statusUrl}. If polling status fails, ensure your token has "uploads:read" scope: https://account.mapbox.com/access-tokens/)`;
        }
        throw new Error(msg);
    }
    return (await res.json()) as T;
}

/**
 * Retrieves temporary S3 credentials from Mapbox for staging file uploads.
 *
 * Requests pre-signed S3 credentials from Mapbox Uploads API. These credentials are
 * temporary and scoped to a specific S3 bucket/key for staging GeoJSON files before
 * Mapbox processes them into vector tiles.
 *
 * @param {string} username - Mapbox account username (from MAPBOX_USERNAME env var).
 * @param {string} token - Mapbox access token with uploads:write scope.
 * @returns {Promise<MapboxCredentials>} Promise resolving to S3 credentials including
 *   accessKeyId, secretAccessKey, sessionToken, bucket, key, and staging URL.
 *
 * @throws {Error} If API request fails (network error, invalid token, missing permissions).
 *
 * Side effects: Makes POST request to Mapbox Uploads API.
 *
 * @example
 * const creds = await getS3Credentials("myusername", "pk.eyJ1...")
 * // Returns: { accessKeyId: "...", secretAccessKey: "...", bucket: "...", key: "...", url: "..." }
 */
async function getS3Credentials(username: string, token: string): Promise<MapboxCredentials> {
    const url = `https://api.mapbox.com/uploads/v1/${encodeURIComponent(username)}/credentials?access_token=${encodeURIComponent(token)}`;
    return await mapboxFetch<MapboxCredentials>(url, { method: "POST" });
}

/**
 * Uploads GeoJSON file to S3 staging bucket using temporary Mapbox credentials.
 *
 * Uses AWS S3 SDK to upload the file bytes to the bucket/key specified in credentials.
 * The S3 region is hardcoded to us-east-1 as required by Mapbox's staging infrastructure.
 *
 * @param {MapboxCredentials} creds - S3 credentials from getS3Credentials, including bucket, key, and AWS credentials.
 * @param {Uint8Array} body - File contents as bytes (typically GeoJSON string encoded as UTF-8).
 * @param {string} contentType - MIME type, should be "application/geo+json" for GeoJSON files.
 * @returns {Promise<void>} Resolves when upload completes successfully.
 *
 * @throws {Error} If S3 upload fails (network error, invalid credentials, bucket/key issues).
 *
 * Side effects: Uploads file to AWS S3 staging bucket.
 *
 * @example
 * const creds = await getS3Credentials(username, token)
 * const fileBytes = Buffer.from(JSON.stringify(geojson))
 * await uploadToS3(creds, fileBytes, "application/geo+json")
 */
async function uploadToS3(creds: MapboxCredentials, body: Uint8Array, contentType: string) {
    const s3 = new S3Client({
        region: "us-east-1",
        credentials: {
            accessKeyId: creds.accessKeyId,
            secretAccessKey: creds.secretAccessKey,
            sessionToken: creds.sessionToken,
        },
    });

    await s3.send(
        new PutObjectCommand({
            Bucket: creds.bucket,
            Key: creds.key,
            Body: body,
            ContentType: contentType,
        })
    );
}

/**
 * Creates a Mapbox upload job that processes staged S3 file into vector tiles.
 *
 * Initiates the Mapbox upload process by creating an upload job. Mapbox will fetch
 * the file from the staged S3 URL and process it into a tileset. Returns an upload ID
 * that can be used to poll for completion status.
 *
 * @param {string} username - Mapbox account username.
 * @param {string} token - Mapbox access token with uploads:write scope.
 * @param {string} stagedUrl - S3 URL where the GeoJSON file was staged (from creds.url).
 * @param {string} tileset - Target tileset identifier (e.g., "username.tileset-name").
 *   Must follow Mapbox naming conventions: lowercase, alphanumeric, dots, hyphens, underscores.
 * @param {string} name - Human-readable name for the upload (typically filename).
 * @returns {Promise<{id: string}>} Promise resolving to upload job ID for status polling.
 *
 * @throws {Error} If API request fails (invalid tileset name, S3 URL not accessible, token issues).
 *
 * Side effects: Creates upload job in Mapbox, triggers asynchronous tile processing.
 *
 * @example
 * const upload = await createUpload("myusername", token, creds.url, "myusername.data", "sample-data.json")
 * // Returns: { id: "upload-id-12345" }
 */
async function createUpload(username: string, token: string, stagedUrl: string, tileset: string, name: string) {
    const url = `https://api.mapbox.com/uploads/v1/${encodeURIComponent(username)}?access_token=${encodeURIComponent(token)}`;

    return await mapboxFetch<{ id: string }>(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
            url: stagedUrl,
            tileset,
            name,
        }),
    });
}

/**
 * Polls Mapbox API to check the status of an upload job.
 *
 * Retrieves current status of an upload job including completion state, progress percentage,
 * error messages (if failed), and final tileset identifier (if completed).
 *
 * @param {string} username - Mapbox account username.
 * @param {string} token - Mapbox access token with uploads:read scope.
 * @param {string} uploadId - Upload job ID returned from createUpload.
 * @returns {Promise<MapboxUploadStatus>} Promise resolving to status object with:
 *   - id: Upload job ID
 *   - complete: Boolean indicating if processing finished
 *   - error: Optional error message if upload failed
 *   - tileset: Optional final tileset identifier (e.g., "username.tileset-name")
 *   - progress: Optional progress percentage (0-100)
 *
 * @throws {Error} If API request fails (network error, invalid uploadId, token issues).
 *
 * Side effects: Makes GET request to Mapbox Uploads API.
 *
 * @example
 * const status = await getUploadStatus("myusername", token, "upload-id-12345")
 * if (status.complete) {
 *   console.log(`Tileset ready: ${status.tileset}`)
 * }
 */
async function getUploadStatus(username: string, token: string, uploadId: string): Promise<MapboxUploadStatus> {
    const url = `https://api.mapbox.com/uploads/v1/${encodeURIComponent(username)}/${encodeURIComponent(uploadId)}?access_token=${encodeURIComponent(token)}`;
    return await mapboxFetch<MapboxUploadStatus>(url);
}

async function sleep(ms: number) {
    await new Promise((r) => setTimeout(r, ms));
}

/**
 * Main function that orchestrates the complete Mapbox upload workflow.
 *
 * Executes a 4-step process: (1) reads and normalizes GeoJSON file, (2) gets S3 staging credentials,
 * (3) uploads file to S3 and creates Mapbox upload job, (4) polls upload status until completion.
 * Polls up to 60 times with 5-second intervals (5 minutes total timeout).
 *
 * Requires environment variables: MAPBOX_USERNAME, MAPBOX_TOKEN, MAPBOX_TILESET.
 * Accepts optional command-line argument for input file path (defaults to "sample-data.json").
 *
 * @returns {Promise<void>} Resolves when upload completes successfully.
 *
 * @throws {Error} If required environment variables are missing (via mustEnv).
 * @throws {Error} If file cannot be read or parsed as GeoJSON.
 * @throws {Error} If any API call fails (S3 upload, Mapbox API).
 * @throws {Error} If upload job fails (st.error is set).
 * @throws {Error} If upload doesn't complete within 5 minutes (60 polling attempts).
 *
 * Side effects:
 *   - Reads file from filesystem
 *   - Makes API calls to Mapbox and AWS S3
 *   - Logs progress to console
 *   - Creates tileset in Mapbox account
 *
 * @example
 * // Run with default file
 * node scripts/mapbox-upload.ts
 *
 * // Run with custom file
 * node scripts/mapbox-upload.ts path/to/data.geojson
 */
async function main() {
    const username = mustEnv("MAPBOX_USERNAME");
    const token = mustEnv("MAPBOX_TOKEN"); 
    const tileset = mustEnv("MAPBOX_TILESET");
    const inputPath = process.argv[2] ?? "sample-data.json";

    // read + normalize GeoJSON
    const rawText = await readFile(inputPath, "utf8");
    const rawJson = JSON.parse(rawText);
    const fc = toFeatureCollection(rawJson);
    const fcBytes = Buffer.from(JSON.stringify(fc));

    console.log(`1) Getting S3 credentials...`);
    const creds = await getS3Credentials(username, token);

    console.log(`2) Uploading to S3 staging... bucket=${creds.bucket}, key=${creds.key}`);
    await uploadToS3(creds, fcBytes, "application/geo+json");

    const uploadName = basename(inputPath);
    console.log(`3) Creating Mapbox upload -> tileset=${tileset}`);
    const created = await createUpload(username, token, creds.url, tileset, uploadName);

    console.log(`Upload id: ${created.id}`);
    console.log(`4) Polling status...`);

    for (let i = 0; i < 60; i++) {
        const st = await getUploadStatus(username, token, created.id);

        if (st.error) {
            throw new Error(`Upload failed: ${st.error}`);
        }

        if (st.complete) {
            console.log(`Complete. Tileset: ${st.tileset ?? tileset}`);
            console.log(`Use it as source: mapbox://${st.tileset ?? tileset}`);
            return;
        }

        console.log(`... not complete yet (try ${i + 1}/60)`);
        await sleep(5000);
    }

    throw new Error("Timed out waiting for upload to complete");
}

main().catch((e) => {
    console.error(e);
    process.exit(1);
});