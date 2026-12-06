import app from "./app.js";
import { config } from "./config.js";
import { pool } from "./db.js";

try {
  await pool.query("SELECT 1");
  const server = app.listen(config.port, config.host, () => {
    console.log(`Orbit API listening on ${config.host}:${config.port}`);
  });

  function shutdown(signal) {
    console.log(`${signal} received; closing the API.`);
    server.close(async (error) => {
      if (error) {
        console.error("Could not close the HTTP server cleanly:", error);
        process.exitCode = 1;
      }
      await pool.end();
    });
  }

  process.once("SIGTERM", () => shutdown("SIGTERM"));
  process.once("SIGINT", () => shutdown("SIGINT"));
} catch (error) {
  console.error("API startup failed:", error);
  await pool.end();
  process.exitCode = 1;
}
