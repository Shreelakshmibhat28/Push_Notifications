import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();

const TEST_DB_URL = "mongodb://localhost:27017/notifications_test";

export const connectTestDB = async () => {
  await mongoose.connect(TEST_DB_URL);
};

export const disconnectTestDB = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
};

export const clearCollections = async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
};
