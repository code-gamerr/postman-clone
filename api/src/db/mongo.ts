import mongoose from "mongoose";
import { config } from "../config/index.js";
import { logger } from "./logger.js";

export async function connectMongo() {
  mongoose.set("strictQuery", true);
  await mongoose.connect(config.MONGODB_URI);
  logger.info("MongoDB connected");
}

export async function disconnectMongo() {
  await mongoose.disconnect();
  logger.info("MongoDB disconnected");
}

export function mongoHealth() {
  const state = mongoose.connection.readyState;
  return {
    status: state === 1 ? "up" : "down",
    readyState: state,
  };
}
