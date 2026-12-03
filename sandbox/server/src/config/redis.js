import Redis from 'ioredis';
import { deletePod } from '../kubernetes/pod.js';
import { deleteService } from '../kubernetes/service.js';

const redis=new Redis(process.env.REDIS_URL);

const subscriber = new Redis(process.env.REDIS_URL); // For listening to messages

// Function to create a sandbox key with expiration
export async function createSandboxKey(sandboxId) {
    await redis.set(`sandbox:${sandboxId}`, JSON.stringify({
        status: 'active',
    }),"EX", 60*20);    
}


subscriber.config('SET','notify-keyspace-events', 'Ex'); // Enable keyspace notifications for expired events

subscriber.subscribe('__keyevent@0__:expired') // Subscribe to expired events in the default database (0)

subscriber.on('message', async (channel, key) => {
    console.log(`Key expired: ${key}`);
    const sandboxId = key.split(':')[1]; // Extract the sandboxId from the key
    await deletePod(sandboxId);
    await deleteService(sandboxId);
}); // Handle the expired key event as needed

export default {redis, subscriber};