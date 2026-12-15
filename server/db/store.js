import User from "./userModel.js";
import Photo from "./photoModel.js";
import SchemaInfo from "./schemaInfo.js";
import { seedDatabase } from "./seed.js";
import { connectDatabase } from "./connect.js";
const fields = "_id first_name last_name location description occupation";
export const mongo = {
  users: () => User.find().select(fields).sort({ _id: 1 }).lean(),
  user: (id) => User.findById(id).select(fields).lean(),
  login: (login_name) =>
    User.findOne({ login_name }).select("+password").lean(),
  register: (data) => User.create(data),
  photos: (id) =>
    Photo.find(id ? { user_id: id } : {})
      .sort({ _id: 1 })
      .lean(),
  upload: (data) => Photo.create(data),
  comment: async (id, c) =>
    (await Photo.updateOne({ _id: id }, { $push: { comments: c } }))
      .matchedCount,
  info: () => SchemaInfo.findOne().select("_id __v load_date_time").lean(),
};
export async function openStore() {
  await connectDatabase();
  await User.init();
  if (
    !(await User.exists({})) &&
    !(await Photo.exists({})) &&
    !(await SchemaInfo.exists({}))
  )
    await seedDatabase();
  console.log("MongoDB connected");
  return mongo;
}
