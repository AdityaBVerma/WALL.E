import pkg from "pg";
import dotenv from "dotenv";

dotenv.config();

const { Client } = pkg;

export const createDatabase = async () => {
    const client = new Client({
        user: process.env.DB_USER,
        host: process.env.DB_HOST,
        database: "postgres",
        password: process.env.DB_PASSWORD,
        port: Number(process.env.DB_PORT || 5432),
        ssl: process.env.DB_SSL === "true"
            ? { rejectUnauthorized: true }
            : false
    });

    try {
        await client.connect();

        const result = await client.query(
            "SELECT 1 FROM pg_database WHERE datname = $1",
            ["airquality"]
        );

        if (result.rowCount === 0) {
            await client.query("CREATE DATABASE airquality");
            console.log("airquality database created");
        } else {
            console.log("airquality database already exists");
        }
    } finally {
        await client.end();
    }
};
