
import pkg from "pg";

const { Pool } = pkg;

console.log("DB CONFIG:", {
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    port: process.env.DB_PORT
});

export const pool = new Pool({
    user: process.env.DB_USER,
    host: process.env.DB_HOST,
    database: process.env.DB_NAME,
    password: process.env.DB_PASSWORD,
    port: Number(process.env.DB_PORT || 5432),
    max: Number(process.env.DB_POOL_SIZE || 5),
    ssl: process.env.DB_SSL === "true"
        ? { rejectUnauthorized: true }
        : false,

    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
    /*
        user: "postgres",
        host: "localhost",
        database: "air_quality",
        password: "password",
        port: 5432,
    */
});
pool.on("error", (err) => {
    console.error("Unexpected PostgreSQL pool error:", err);
});