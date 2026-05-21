import amqp from "amqplib";
import dotenv from "dotenv";
dotenv.config();

let channel;

export const connectRabbit = async () => {
  const conn = await amqp.connect(process.env.RABBITMQ_URL || "amqp://localhost");
  channel = await conn.createChannel();
  

  await channel.assertQueue("notification_queue", { durable: true });
  await channel.assertQueue("notification_dlq", { durable: true });
};

export const getChannel = () => channel;