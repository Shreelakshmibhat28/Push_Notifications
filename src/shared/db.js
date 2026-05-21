import mongoose from "mongoose";
import dotenv from  "dotenv";
dotenv.config()

mongoose.connect(process.env.MONGODB_URL || "mongodb://localhost:27017/notifications");

const NotificationSchema = new mongoose.Schema({
  userId: String,
  message: String,
  scheduleAt: Date,
  status: String,
  subscription: Object
});

export default mongoose.model("Notification", NotificationSchema);