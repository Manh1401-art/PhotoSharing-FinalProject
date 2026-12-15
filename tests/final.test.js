import { test } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createApp } from "../server/app.js";
import { mongoOptions } from "../server/db/local.js";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import { mongoose } from "../server/db/connect.js";
test("Final Project - account, session, upload, comment and logout", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "photo-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const database = await MongoMemoryServer.create(mongoOptions);
  t.after(async () => {
    await mongoose.disconnect();
    await database.stop();
  });
  await mongoose.connect(database.getUri());
  const app = createApp(undefined, dir);
  const client = request.agent(app);
  await client.get("/user/list").expect(401);
  await client.post("/admin/logout").expect(400);
  await client.post("/photos/new").expect(401);
  const account = {
    login_name: "manh",
    password: "test123",
    first_name: "Duc",
    last_name: "Manh",
  };
  for (const field of Object.keys(account))
    await client
      .post("/user")
      .send({ ...account, [field]: " " })
      .expect(400);
  const reg = await client.post("/user").send(account).expect(200);
  assert.equal(reg.body.login_name, "manh");
  assert.ok(!("password" in reg.body));
  await client.post("/user").send(account).expect(400);
  await client
    .post("/admin/login")
    .send({ ...account, password: "wrong" })
    .expect(400);
  const { body: user } = await client
    .post("/admin/login")
    .send(account)
    .expect(200);
  assert.equal(user._id, reg.body._id);
  assert.ok(!("password" in user));
  await client.get("/admin/session").expect(200);
  await client.post("/photos/new").expect(400);
  const { body: p } = await client
    .post("/photos/new")
    .attach("uploadedphoto", "server/images/kenobi1.jpg")
    .expect(200);
  assert.equal(p.user_id, user._id);
  await client.get("/images/" + p.file_name).expect(200);
  await request(app)
    .get("/images/" + p.file_name)
    .expect(401);
  const path = "/commentsOfPhoto/" + p._id;
  await client.post(path).send({ comment: " " }).expect(400);
  await client
    .post(path)
    .send({ comment: "Nice!", user_id: "other" })
    .expect(200);
  const { body: list } = await client
    .get("/photosOfUser/" + user._id)
    .expect(200);
  assert.equal(list[0].comments[0].user._id, user._id);
  assert.equal(list[0].comments[0].comment, "Nice!");
  assert.ok(list[0].comments[0].date_time);
  await client.post("/admin/logout").expect(200);
  await client.get("/user/list").expect(401);
});
