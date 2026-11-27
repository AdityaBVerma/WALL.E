import dotenv from "dotenv";
import net from "node:net";


dotenv.config();

const { createDatabase } =
    await import("./createDatabase.js");

const { default: initDB } =
    await import("../src/db/initDB.js");

const { pool } =
    await import("../src/db/db.js");

const testDatabaseConnection = () => {
    return new Promise((resolve) => {
        const socket = net.createConnection({
            host: process.env.DB_HOST,
            port: Number(process.env.DB_PORT || 5432),
            timeout: 5000
        });

        socket.on("connect", () => {
            console.log("TCP connection to TimescaleDB successful");
            socket.end();
            resolve(true);
        });

        socket.on("timeout", () => {
            console.error("TCP connection timed out");
            socket.destroy();
            resolve(false);
        });

        socket.on("error", (err) => {
            console.error("TCP connection failed:", err.message);
            resolve(false);
        });
    });
};
try {
    const connected = await testDatabaseConnection();

    if (!connected) {
        throw new Error("Cannot establish TCP connection to TimescaleDB");
    }

    await createDatabase();

    await pool.query(
        'CREATE EXTENSION IF NOT EXISTS timescaledb;'
    );

    console.log("TimescaleDB extension enabled");

    const result = await pool.query(`
        SELECT name, default_version, installed_version
        FROM pg_available_extensions
        WHERE name = 'timescaledb'
    `);

    console.log("TIMESCALE CHECK:", result.rows);

    await initDB();

    console.log("Database setup completed");

} catch (error) {
    console.error("Database migration failed:", error);
    process.exitCode = 1;

} finally {
    await pool.end();
}