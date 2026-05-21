import webpush from "web-push";
import Notification from "./db.js";

webpush.setVapidDetails(
  "mailto:yashavanthyk3@gmail.com",
  process.env.PUBLIC_KEY,
  process.env.PRIVATE_KEY
);

export const send = async ({ userId, message }) => {
  console.log(userId, message);
  const user = await Notification.findOne({ userId });

  if (!user?.subscription) {
    throw new Error("User not subscribed");
  }

  const payload = JSON.stringify({
    title: "New Notification",
    message,
    timestamp: new Date()
  });

  console.log(payload);

  return webpush.sendNotification(user.subscription, payload);
};