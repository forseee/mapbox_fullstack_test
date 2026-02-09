import "dotenv/config";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
    console.error("Missing DATABASE_URL. Set it in backend/.env (see backend/.env.example).");
    process.exit(1);
}

/**
 * PostgreSQL connection pool for database operations.
 *
 * Creates a connection pool using the DATABASE_URL environment variable.
 * The pool manages multiple database connections and handles connection lifecycle,
 * making it suitable for concurrent requests. Exits process if DATABASE_URL is not set.
 *
 * @type {Pool}
 *
 * @throws {Error} Process exits with code 1 if DATABASE_URL environment variable is missing.
 *
 * Side effects: 
 *   - Validates DATABASE_URL on module load
 *   - Exits process if DATABASE_URL is undefined
 *   - Creates PostgreSQL connection pool
 *
 * @example
 * // Use in queries
 * const result = await pool.query("SELECT * FROM sample_features")
 */
export const pool = new Pool({
    connectionString,
});
