import { Router } from "express";
import { Types } from "mongoose";
import { randomUUID } from "node:crypto";
import { writeFile, unlink } from "node:fs/promises";
import { join } from "node:path";
import multer from "multer";
import { hashPassword, matches } from "./password.js";

const brief = ({ _id, first_name, last_name }) => ({
  _id,
  first_name,
  last_name,
});
const text = (v) => (typeof v === "string" ? v.trim() : "");
const valid = (id) => /^[a-f\d]{24}$/i.test(id);
const upload = multer({
  limits: { files: 1, fileSize: 8 * 1024 * 1024, fields: 4 },
}).any();
function imageType(b) {
  if (!b) return;
  if (b.subarray(0, 3).toString("hex") === "ffd8ff") return "jpg";
  if (b.subarray(0, 8).toString("hex") === "89504e470d0a1a0a") return "png";
  if (/^GIF8[79]a/.test(b.toString("ascii", 0, 6))) return "gif";
  if (
    b.toString("ascii", 0, 4) === "RIFF" &&
    b.toString("ascii", 8, 12) === "WEBP"
  )
    return "webp";
}
export function createApi(db, images) {
  const api = Router();
  api.post("/user", async (req, res) => {
    const body = req.body || {};
    for (const key of ["login_name", "first_name", "last_name", "password"]) {
      if (!text(body[key]))
        return res.status(400).json(key + " must be a non-empty string.");
    }
    const login_name = text(body.login_name);
    if (await db.login(login_name))
      return res.status(400).json("Login name is already taken.");
    const user = await db.register({
      login_name,
      password: await hashPassword(body.password),
      first_name: text(body.first_name),
      last_name: text(body.last_name),
      location: text(body.location),
      occupation: text(body.occupation),
      description: text(body.description),
    });
    res.json({ ...brief(user), login_name });
  });
  api.post("/admin/login", async (req, res, next) => {
    const name = text(req.body?.login_name);
    const user = name && (await db.login(name));
    if (
      !user ||
      !text(req.body?.password) ||
      !(await matches(req.body.password, user.password))
    )
      return res.status(400).json("Incorrect login name or password.");
    req.session.regenerate((err) => {
      if (err) return next(err);
      req.session.user = brief(user);
      res.json(req.session.user);
    });
  });
  api.post("/admin/logout", (req, res, next) => {
    if (!req.session.user)
      return res.status(400).json("You are already logged out.");
    req.session.destroy((err) =>
      err ? next(err) : res.clearCookie("photo.sid").json({ ok: true }),
    );
  });
  api.use((req, res, next) =>
    req.session.user ? next() : res.status(401).json("Please Login"),
  );
  api.get("/admin/session", (req, res) => res.json(req.session.user));
  api.get("/user/list", async (req, res) =>
    res.json((await db.users()).map(brief)),
  );
  api.get("/user/stats", async (req, res) => {
    const stats = new Map(
      (await db.users()).map(({ _id }) => [
        String(_id),
        { _id, photo_count: 0, comment_count: 0 },
      ]),
    );
    for (const p of await db.photos()) {
      const owner = stats.get(String(p.user_id));
      if (owner) owner.photo_count++;
      for (const c of p.comments) {
        const author = stats.get(String(c.user_id));
        if (author) author.comment_count++;
      }
    }
    res.json([...stats.values()]);
  });
  api.param("id", async (req, res, next, id) => {
    const u = valid(id) && (await db.user(id));
    if (!u)
      return res
        .status(400)
        .json({ error: "User not found for the supplied ID." });
    req.profile = u;
    next();
  });
  api.get("/user/:id", (req, res) => {
    const { location, description, occupation } = req.profile;
    res.json({ ...brief(req.profile), location, description, occupation });
  });
  api.get("/photosOfUser/:id", async (req, res) => {
    const authors = new Map(
      (await db.users()).map((u) => [String(u._id), brief(u)]),
    );
    res.json(
      (await db.photos(req.profile._id)).map(
        ({ _id, user_id, file_name, date_time, comments }) => ({
          _id,
          user_id,
          file_name,
          date_time,
          comments: comments.map((c) => ({
            _id: c._id,
            comment: c.comment,
            date_time: c.date_time,
            user: authors.get(String(c.user_id)) || {
              _id: c.user_id,
              first_name: "Unknown",
              last_name: "user",
            },
          })),
        }),
      ),
    );
  });
  api.get("/commentsOfUser/:id", async (req, res) => {
    const comments = [];
    for (const {
      _id,
      user_id,
      file_name,
      comments: list,
    } of await db.photos()) {
      for (const c of list)
        if (String(c.user_id) === String(req.profile._id))
          comments.push({
            _id: c._id,
            comment: c.comment,
            date_time: c.date_time,
            photo: { _id, user_id, file_name },
          });
    }
    comments.sort((a, b) => new Date(b.date_time) - new Date(a.date_time));
    res.json({ user: brief(req.profile), comments });
  });
  api.post("/commentsOfPhoto/:photo_id", async (req, res) => {
    const comment = text(req.body?.comment);
    if (!comment) return res.status(400).json("Comment cannot be empty.");
    const id = req.params.photo_id;
    const c = {
      _id: new Types.ObjectId(),
      comment,
      date_time: new Date(),
      user_id: req.session.user._id,
    };
    if (!valid(id) || !(await db.comment(id, c)))
      return res.status(400).json("Photo not found.");
    res.json({
      _id: c._id,
      comment,
      date_time: c.date_time,
      user: req.session.user,
    });
  });
  api.post("/photos/new", upload, async (req, res) => {
    const data = req.files?.[0]?.buffer;
    const ext = imageType(data);
    if (!ext)
      return res.status(400).json("Choose a JPEG, PNG, GIF or WebP image.");
    const file_name = randomUUID() + "." + ext;
    const path = join(images, file_name);
    await writeFile(path, data, { flag: "wx" });
    try {
      const photo = await db.upload({
        file_name,
        user_id: req.session.user._id,
        date_time: new Date(),
        comments: [],
      });
      res.json(photo);
    } catch (err) {
      await unlink(path);
      throw err;
    }
  });
  api.get("/test/info", async (req, res) => res.json(await db.info()));
  return api;
}
