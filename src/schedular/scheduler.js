import Notification from "../shared/db.js";
import { connectRabbit, getChannel } from "../api/rabbitmq.js";

const runScheduler = async () => {
  await connectRabbit();
  const channel = getChannel();

  setInterval(async () => {
    const now = new Date();

    const jobs = await Notification.find({
      scheduleAt: { $lte: now },
      status: "scheduled"
    });
    console.log(jobs);

    for (const job of jobs) {
      channel.sendToQueue(
        "notification_queue",
        Buffer.from(JSON.stringify(job)),
        { persistent: true }
      );

      job.status = "queued";
      await job.save();
    }
  }, 5000);
};

runScheduler();