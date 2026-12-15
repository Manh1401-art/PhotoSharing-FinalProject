import { MongoMemoryServer } from "mongodb-memory-server-core";
import { mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export const mongoOptions = {
  binary: { version: "7.0.24" },
  instance: {
    storageEngine: "wiredTiger",
    ip: "127.0.0.1",
    args: process.platform === "win32" ? [] : ["--nounixsocket"],
  },
};

// Persist MongoDB files on disk across restarts.
export async function startLocalMongo() {
  const base = process.env.CODESPACES === "true" ? process.cwd() : homedir();
  const dbPath = join(base, ".photo-sharing-manh", "mongodb");
  await mkdir(dbPath, { recursive: true });
  console.log("Starting MongoDB. The first launch downloads mongod 7.0.24.");
  const db = await MongoMemoryServer.create({
    ...mongoOptions,
    instance: { ...mongoOptions.instance, dbPath },
  });
  process.env.DB_URL = db.getUri();
  return db;
}
