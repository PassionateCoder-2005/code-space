import amqplib from "amqplib";

const QUEUE = "auth_notification_queue";

const connection= await amqplib.connect(process.env.RABBITMQ_URL); // Connect to RabbitMQ server

const channel= await connection.createChannel(); // Create a channel

await channel.assertQueue(QUEUE, { durable: true }); // Ensure the queue exists

export async function sendNotification(message) {
  try {
    await channel.sendToQueue(QUEUE, Buffer.from(JSON.stringify(message)), { persistent: true });
    console.log("Notification sent:", message);
  } catch (error) {
    console.error("Error sending notification:", error);
  }
}