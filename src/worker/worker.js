import amqp from "amqplib";
import { send } from "../shared/push.js";

const startWorker = async () => {
  const conn = await amqp.connect(process.env.RABBITMQ_URL || "amqp://localhost");
  const channel = await conn.createChannel();

  await channel.assertQueue("notification_queue", { durable: true });
  await channel.assertQueue("notification_dlq", { durable: true });

  channel.consume("notification_queue", async (msg) => {
    const data = JSON.parse(msg.content.toString());
    let attempts = msg.properties.headers?.attempts || 0;

    try {
      await send(data);

      channel.ack(msg);

    } catch (err) {
      attempts++;

      if (attempts >= 3) {
        channel.sendToQueue("notification_dlq", msg.content);
        channel.ack(msg);
      } else {
        channel.sendToQueue("notification_queue", msg.content, {
          headers: { attempts }
        });
        channel.ack(msg);
      }
    }
  });
};

startWorker();