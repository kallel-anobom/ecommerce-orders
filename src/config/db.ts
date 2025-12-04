import mongoose from "mongoose";
import { env } from "./env";

export const connectToDatabase = async () => {
  try {
    await mongoose.connect(env.mongoUri, {
      maxPoolSize: 10,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    console.log("Connected to database");
  } catch (error) {
    console.error("Error connecting to database", error);
    throw error;
  }
};
