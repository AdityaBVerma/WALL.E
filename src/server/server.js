import dotenv from "dotenv";
dotenv.config();

// import { connect } from "../config/redis.js";
import app from "./app.js";
// import initDB from "../db/initDB.js";
import { pool } from "../db/db.js";
const startServer = async () => {
  try {
    // await initDB(); 
    // const redisClient = await connect();
    
    // app.locals.redis = redisClient;
		
    await pool.query("SELECT 1");
    const PORT = process.env.PORT || 3000;
    const server = app.listen(PORT, "0.0.0.0", () => {
      console.log(`App is listening on port ${PORT}`);
    });
    const shutdown = async () => {
      console.log("Shutting down API...");
      server.close(async () => {
        await pool.end();
        process.exit(0);
      });
    };
    process.on("SIGTERM", shutdown);
    process.on("SIGINT", shutdown);
  } catch (e) {
    console.error("Error while starting app:", e.message);
    process.exit(1);
  }
};

startServer();


