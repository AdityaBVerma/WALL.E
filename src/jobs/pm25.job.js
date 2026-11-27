import { fetchSensors } from "../services/openaq/fetchSensors.js";
import { fetchLocations } from "../services/openaq/fetchLocations.js";

import { setSensorsRedis } from "../services/redis/sensor.cache.js";
import { setLocationsRedis } from "../services/redis/location.cache.js";

import { connect } from "../config/redis.js";
import { aggregateData } from "../services/aggregation/pm25.aggregate.js";

import initDB from "../db/initDB.js";
import { insertAggregated } from "../services/timescaledb/insertAggregated.js";
import { insertLocation } from "../services/timescaledb/insertLocation.js";
import { pool } from "../db/db.js";

( async () => {
	const redisClient = await connect();// import
	let exitCode = 0;
	// timescale db init
    // await initDB();

	try {
			
			const fetchedSensors = await fetchSensors();
			
			await setSensorsRedis(redisClient, fetchedSensors);
		
			console.log(`${fetchedSensors.length} sensors saved to redis successfully `)
			
			const fetchedLocations = await fetchLocations();
			// console.log(fetchedLocations)
			
			await setLocationsRedis (redisClient, fetchedLocations );
			
			console.log(`${fetchedLocations.length} locations saved to redis successfully `)
			// console.log(await redisClient.keys("*"));
			
			// put in locations table
			await insertLocation(fetchedLocations);
			console.log("Location data inserted")

			// const test = await redisClient.hGetAll("openaq:sensor:8539597");
			// console.log(test);

			const aggregatedData = await aggregateData(redisClient);

			// put in timescale db
			await insertAggregated(aggregatedData);
		
			console.log("Sensor data inserted");
			
			// // just refresh the materialized view
			// await pool.query(`
			// 	SET max_parallel_workers_per_gather = 0;
			// 	REFRESH MATERIALIZED VIEW monthly_pm25;
			// `);
	}catch (error) {
        console.error("PM2.5 WORKER FAILED:", error);
        exitCode = 1;

    } finally {
        if (redisClient?.isOpen) {
            try {
                await redisClient.quit();
                console.log("Redis connection closed");
            } catch (error) {
                console.error("Redis cleanup failed:", error);
                exitCode = 1;
            }
        }
        try {
            await pool.end();
            console.log("PostgreSQL pool closed");
        } catch (error) {
            console.error("PostgreSQL cleanup failed:", error);
            exitCode = 1;
        }
    }
    process.exitCode = exitCode;
})();