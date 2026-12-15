import "dotenv/config";
import mongoose from "mongoose";
export async function connectDatabase() {
  const uri = process.env.DB_URL || process.env.MONGODB_URI;
  if (!uri)
    throw new Error(
      "Missing DB_URL. Copy .env.example to .env and configure MongoDB.",
    );
  const dbName = process.env.MONGODB_DB || "photo_sharing_final";
  if (["admin", "local", "config"].includes(dbName))
    throw new Error("Use a dedicated lab database.");
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 10000 });
}
export { mongoose };
