import express from "express";
import { createServer } from "vite";
import { config } from "dotenv";
import { openStore } from "./server/db/store.js";
import { createApp } from "./server/app.js";
import { mongoose } from "./server/db/connect.js";
import { startLocalMongo } from "./server/db/local.js";

config({ path: "server/.env", quiet: true });
let database, vite, server;
let closing = false;
async function stop() {
  if (closing) return;
  closing = true;
  server?.close();
  await vite?.close();
  await mongoose.disconnect();
  if (database) await database.stop({ doCleanup: false });
}
async function start() {
  if (!process.env.DB_URL && !process.env.MONGODB_URI)
    database = await startLocalMongo();
  const app = express();
  const api = createApp(await openStore());
  app.use("/api", api);
  // Also expose the exact routes specified by the assignment.
  app.use((req, res, next) => {
    const root = req.path.split("/")[1];
    if (
      [
        "admin",
        "user",
        "photosOfUser",
        "commentsOfUser",
        "commentsOfPhoto",
        "images",
        "test",
      ].includes(root) ||
      req.path === "/photos/new"
    )
      return api(req, res);
    next();
  });
  vite = await createServer({
    server: { middlewareMode: true, hmr: false },
    appType: "spa",
  });
  app.use(vite.middlewares);
  const host = process.env.CODESPACES === "true" ? "0.0.0.0" : "127.0.0.1";
  server = app.listen(3000, host, () =>
    console.log("Photo Sharing: http://localhost:3000"),
  );
  server.on("error", async (err) => {
    console.error("Server:", err.code);
    process.exitCode = 1;
    await stop();
  });
}
process.once("SIGINT", stop);
process.once("SIGTERM", stop);
try {
  await start();
} catch (err) {
  console.error(
    "Startup failed:",
    err.name,
    err.code || "",
    "Check MongoDB settings, download access and Node version.",
  );
  process.exitCode = 1;
  await stop();
}
