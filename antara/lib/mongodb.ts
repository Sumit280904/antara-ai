import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error("Please define the MONGODB_URI environment variable inside .env.local");
}

let cached = (global as any).mongoose;

if (!cached) {
  cached = (global as any).mongoose = { conn: null, promise: null };
}

async function connectToDatabase() {
  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts = {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
    };

    console.log("[MongoDB] Connecting to Atlas...");
    cached.promise = mongoose.connect(MONGODB_URI!, opts).then((mongoose) => {
      console.log("[MongoDB] Connected successfully.");
      return mongoose;
    });
  }
  
  try {
    cached.conn = await cached.promise;
  } catch (e: any) {
    cached.promise = null;
    console.error("[MongoDB] Connection FAILED:", e.message);
    if (e.message?.includes("whitelist") || e.message?.includes("IP")) {
      console.error("[MongoDB] >>> Your current IP is not whitelisted in MongoDB Atlas.");
      console.error("[MongoDB] >>> Go to: https://cloud.mongodb.com > Network Access > Add Current IP Address");
    }
    throw e;
  }
  
  return cached.conn;
}

export default connectToDatabase;
