import express from "express";
import session from "express-session";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { createApi } from "./api.js";
import { mongo } from "./db/store.js";
export function createApp(
  store = mongo,
  images = fileURLToPath(new URL("./images/", import.meta.url)),
) {
  const app = express();
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });
  app.use(
    session({
      name: "photo.sid",
      secret: process.env.SESSION_SECRET || randomBytes(32).toString("hex"),
      resave: false,
      saveUninitialized: false,
      cookie: { httpOnly: true, sameSite: "lax", maxAge: 86400000 },
    }),
  );
  app.use(express.json({ limit: "64kb" }));
  app.use(createApi(store, images));
  app.use("/images", express.static(images, { index: false }));
  app.use((req, res) =>
    res.status(404).json({ error: "API endpoint not found." }),
  );
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.code === 11000)
      return res.status(400).json("Login name is already taken.");
    if (error.name === "MulterError" || error.status === 413)
      return res.status(400).json("Choose one image up to 8 MB.");
    if (error.status === 400)
      return res.status(400).json({ error: error.message });
    res
      .status(500)
      .json({ error: "Unable to save or retrieve data. Please try again." });
  });
  return app;
}
