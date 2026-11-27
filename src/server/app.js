import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { pool } from "../db/db.js";
import { containerClient } from "../config/blobStorage.js";

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.get("/test", (req, res) => {
  res.send("Hello dev");
});


app.get("/pm25", async (req, res) => {
  try {
    const blobClient = containerClient.getBlobClient("pm25.json");

    const downloadResponse = await blobClient.downloadToBuffer();

    const jsonData = JSON.parse(
      downloadResponse.toString("utf-8")
    );

    res.status(200).json(jsonData);

  } catch (error) {
    console.error("Error fetching PM2.5 data:", error.message);

    res.status(500).json({
      error: "Unable to fetch PM2.5 data"
    });
  }
});


/**
 * "/pm25/monthly"
 * [
    {
      "city": "2912 Coffey",
      "month_label": "March 2026",
      "year": 2026,
      "month": 3,
      "avg_pm25": 1.5
    },
    {
      "city": "2912 Coffey",
      "month_label": "April 2026",
      "year": 2026,
      "month": 4,
      "avg_pm25": 6
    }
  ]
*/
app.get("/pm25/monthly", async(req, res) => {
  try{
    
    const results = await pool.query(`
      SELECT * FROM monthly_pm25
      ORDER BY city, month
    `);

    const formatted = results.rows.map(row => ({
      city: row.city,
      month_label: new Date(row.month).toLocaleString("en-IN", {
        month: "long",
        year: "numeric"
      }),
      year: new Date(row.month).getUTCFullYear(),
      month: new Date(row.month).getUTCMonth() + 1,
      avg_pm25: row.avg_pm25
    }));
    res.status(200).json(formatted);
  } catch (error) {
    console.error("problem in getting monthly data : ", error.message);
    res.status(500).json({ error: "Internal Server Error" });
  }
})

app.get("/pm25/location", async(req, res) => {
  try {
    // const {latitude, longitude} = req.params;
    const results = await pool.query(`
      SELECT * FROM locations;
    `);
    res.status(200).json(results.rows);
  } catch (error) {
    console.error("problem in fetching location data : ", error.message);
    res.status(500).json({ error: "Internal Server Error" });
  }
})

app.get("/pm25/location/cordinate", async(req, res) => {
  try {
    const {latitude, longitude} = req.query;
    console.log(latitude);
    console.log(longitude);
    if(!latitude || !longitude){
      return res.status(400).json({error : "latitude and longitude are required"});
    }
    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    console.log(lat);
    console.log(lon);
    const result = await pool.query(`
  WITH nearest_location AS (
    SELECT id
    FROM locations
    ORDER BY 
      ABS(latitude - $1) + ABS(longitude - $2)

  )
  SELECT 
    time_bucket('1 day', s.time) AS day,
    AVG(s.value) as value,
    s.sensor_id
  FROM sensor_data s
  WHERE 
    s.location_id  in (SELECT id FROM nearest_location)
    AND s.parameter = 'pm2.5'
    AND s.time >= NOW() - INTERVAL '30 days'
  GROUP BY s.sensor_id, day
  ORDER BY day;
`, [lat, lon]);
    

    console.log(result.rows);
    console.log(result);
    return res.status(200).json(result.rows);
  } catch (error) {
    console.error("problem in fetching location data for latitude and longitude: ", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
})

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "healthy",
    service: "walle-api"
  });
});

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    message: "Internal Server Error"
  });
});

export default app;
