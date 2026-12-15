import { hashPassword } from "../password.js";
import User from "./userModel.js";
import Photo from "./photoModel.js";
import SchemaInfo from "./schemaInfo.js";
import models from "../modelData/models.js";

// The source has timezone-less dates. Interpret consistently as UTC, including
// one-digit hours; preserve all original IDs and text.
function sourceDate(value) {
  const m = value.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2}):(\d{2})$/);
  const date = m
    ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]))
    : new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Invalid source date");
  return date;
}
export async function seedDatabase({ reset = false } = {}) {
  const existing = await Promise.all([
    User.countDocuments(),
    Photo.countDocuments(),
    SchemaInfo.countDocuments(),
  ]);
  if (existing.some(Boolean) && !reset)
    throw new Error(
      "Database is not empty. Existing data was preserved.",
    );
  const { users, photos } = await starterData();
  // Validate before deleting anything, and touch only the three lab collections.
  await Promise.all([
    ...users.map((u) => new User(u).validate()),
    ...photos.map((p) => new Photo(p).validate()),
  ]);
  if (reset)
    await Promise.all([
      User.deleteMany({}),
      Photo.deleteMany({}),
      SchemaInfo.deleteMany({}),
    ]);
  await User.insertMany(users);
  await Photo.insertMany(photos);
  await SchemaInfo.create({
    _id: models.schemaInfo()._id,
    version: "1.0",
    load_date_time: new Date(),
  });
  return {
    users: users.length,
    photos: photos.length,
    comments: photos.reduce((n, p) => n + p.comments.length, 0),
  };
}

export async function starterData() {
  const users = await Promise.all(
    models
      .userListModel()
      .map(async (u) => ({
        ...u,
        login_name: u.last_name.toLowerCase(),
        password: await hashPassword("photo123"),
      })),
  );
  const photos = users
    .flatMap((u) => models.photoOfUserModel(u._id))
    .map((p) => ({
      _id: p._id,
      user_id: p.user_id,
      file_name: p.file_name,
      date_time: sourceDate(p.date_time),
      comments: (p.comments || []).map((c) => ({
        _id: c._id,
        comment: c.comment,
        date_time: sourceDate(c.date_time),
        user_id: c.user._id,
      })),
    }));
  return { users, photos };
}
