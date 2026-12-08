import mongoose from "mongoose";
import { config } from "./config";

let connecting: Promise<typeof mongoose> | null = null;

export async function connectDb(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;

  if (!connecting) {
    mongoose.set("strictQuery", true);
    connecting = mongoose.connect(config.mongoUri, {
      serverSelectionTimeoutMS: 8_000,
      maxPoolSize: 20,
      minPoolSize: 2,
    });
  }

  try {
    await connecting;
  } catch (error) {
    connecting = null;
    throw error;
  }

  return mongoose;
}

export async function disconnectDb(): Promise<void> {
  await mongoose.disconnect();
  connecting = null;
}

export function dbState(): "up" | "down" | "connecting" {
  const state = mongoose.connection.readyState;
  if (state === 1) return "up";
  if (state === 2) return "connecting";
  return "down";
}
