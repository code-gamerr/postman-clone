import Redis from "ioredis-mock";

let client: InstanceType<typeof Redis> | null = null;

export function getTestRedis() {
  if (!client) client = new Redis();
  return client;
}

export async function resetTestRedis() {
  if (client) {
    await client.flushall();
  }
}

export async function closeTestRedis() {
  if (client) {
    await client.quit();
    client = null;
  }
}
