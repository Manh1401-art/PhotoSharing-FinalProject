import { mongoOptions } from "../server/db/local.js";
import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import { mongoose } from "../server/db/connect.js";
import { MongoMemoryServer } from "mongodb-memory-server-core";
import request from "supertest";
import { createApp } from "../server/app.js";
import { seedDatabase } from "../server/db/seed.js";
import User from "../server/db/userModel.js";
import Photo from "../server/db/photoModel.js";
let database;
const app = createApp();
const agent = request.agent(app);
const rey = "57231f1a30e4351f4e9f4bda";
const john = "57231f1a30e4351f4e9f4bdc";
const ellen = "57231f1a30e4351f4e9f4bd8";
const fields = (object, names) =>
  assert.deepEqual(Object.keys(object).sort(), names.split(" ").sort());
before(async () => {
  database = await MongoMemoryServer.create(mongoOptions);
  await mongoose.connect(database.getUri(), { dbName: "lab2_isolated_test" });
  assert.deepEqual(await seedDatabase(), {
    users: 6,
    photos: 12,
    comments: 13,
  });
  await agent
    .post("/admin/login")
    .send({ login_name: "ripley", password: "photo123" })
    .expect(200);
});
after(async () => {
  await mongoose.disconnect();
  if (database) await database.stop();
});

test("list returns only minimal fields, even if DB contains extra private fields", async () => {
  await User.collection.updateOne(
    { _id: new mongoose.Types.ObjectId(rey) },
    { $set: { password: "should-never-be-returned" } },
  );
  const { body } = await agent.get("/user/list").expect(200);
  assert.equal(body.length, 6);
  body.forEach((u) => fields(u, "_id first_name last_name"));
  const detail = (await agent.get(`/user/${rey}`).expect(200)).body;
  fields(detail, "_id first_name last_name location description occupation");
  assert.equal(detail.first_name, "Rey");
});
test("invalid and nonexistent user IDs return 400 for both required detail endpoints", async () => {
  for (const id of [
    "bad",
    "000000000000000000000000",
    "57231f1a30e4351f4e9f4bdd",
  ]) {
    for (const prefix of ["/user/", "/photosOfUser/"]) {
      const { body } = await agent.get(prefix + id).expect(400);
      assert.ok(body.error.length > 0);
    }
  }
});
test("photos and all comment authors use exact API field sets", async () => {
  const { body: users } = await agent.get("/user/list");
  let n = 0,
    c = 0;
  for (const user of users) {
    const { body: photos } = await agent
      .get(`/photosOfUser/${user._id}`)
      .expect(200);
    n += photos.length;
    for (const photo of photos) {
      fields(photo, "_id user_id comments file_name date_time");
      assert.equal(photo.user_id, user._id);
      assert.ok(!Number.isNaN(Date.parse(photo.date_time)));
      for (const comment of photo.comments) {
        c++;
        fields(comment, "comment date_time _id user");
        fields(comment.user, "_id first_name last_name");
        assert.ok(users.some((u) => u._id === comment.user._id));
      }
    }
  }
  assert.equal(n, 12);
  assert.equal(c, 13);
});
test("counts measure authored comments, including comments on someone else’s photo", async () => {
  const { body } = await agent.get("/user/stats").expect(200);
  assert.equal(
    body.reduce((s, u) => s + u.photo_count, 0),
    12,
  );
  assert.equal(
    body.reduce((s, u) => s + u.comment_count, 0),
    13,
  );
  assert.equal(body.find((u) => u._id === john).comment_count, 3);
  assert.equal(body.find((u) => u._id === ellen).comment_count, 2);
  const { body: page } = await agent
    .get(`/commentsOfUser/${ellen}`)
    .expect(200);
  assert.equal(page.comments.length, 2);
  assert.ok(page.comments.some((c) => c.photo.user_id === rey));
  for (const comment of page.comments) {
    const photos = (await agent.get(`/photosOfUser/${comment.photo.user_id}`))
      .body;
    const photo = photos.find((p) => p._id === comment.photo._id);
    assert.ok(photo.comments.some((c) => c._id === comment._id));
  }
});
test("API reflects database changes, with empty photos/comments handled", async () => {
  const user = await User.create({
    first_name: "Database",
    login_name: "fixture",
    password: "unused",
    last_name: "Only",
    location: "Lab",
    description: "Stored record",
    occupation: "Test",
  });
  const { body } = await agent.get(`/user/${user._id}`).expect(200);
  assert.equal(body.first_name, "Database");
  assert.deepEqual((await agent.get(`/photosOfUser/${user._id}`)).body, []);
  assert.deepEqual(
    (await agent.get(`/commentsOfUser/${user._id}`)).body.comments,
    [],
  );
  const stats = (await agent.get("/user/stats")).body.find(
    (u) => u._id === String(user._id),
  );
  assert.equal(stats.photo_count, 0);
  assert.equal(stats.comment_count, 0);
  await User.deleteOne({ _id: user._id });
});
test("seed refuses accidental reset, explicit reset is idempotent", async () => {
  await assert.rejects(seedDatabase(), /not empty/);
  assert.deepEqual(await seedDatabase({ reset: true }), {
    users: 6,
    photos: 12,
    comments: 13,
  });
  assert.equal(await Photo.countDocuments(), 12);
  const { body } = await agent.get("/test/info").expect(200);
  fields(body, "_id __v load_date_time");
});
test("unknown API URLs remain JSON errors", async () => {
  const { body } = await agent.get("/user/no/such/path").expect(404);
  assert.ok(body.error);
});
