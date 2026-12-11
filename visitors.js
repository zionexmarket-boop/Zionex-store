// Vercel serverless function: shared visitor counter using Upstash Redis.
// Required Vercel environment variables:
// KV_REST_API_URL
// KV_REST_API_TOKEN
//
// This counts page visits (page loads), not verified unique human visitors.

async function redisCommand(url, token, command) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(command)
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data.error || `Upstash request failed: ${response.status}`);
  }

  return data.result;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;

  if (!url || !token) {
    return res.status(500).json({
      error: "Database environment variables are missing in Vercel."
    });
  }

  try {
    // Use UTC so all visitors share the same day boundary.
    const date = new Date().toISOString().slice(0, 10);
    const dailyKey = `zionex:visits:day:${date}`;
    const totalKey = "zionex:visits:total";

    const [today, total] = await Promise.all([
      redisCommand(url, token, ["INCR", dailyKey]),
      redisCommand(url, token, ["INCR", totalKey])
    ]);

    // Keep daily keys for 3 days; the all-time key has no expiry.
    await redisCommand(url, token, ["EXPIRE", dailyKey, 259200]);

    return res.status(200).json({
      today: Number(today),
      total: Number(total)
    });
  } catch (error) {
    console.error("Upstash visitor counter error:", error);
    return res.status(500).json({ error: "Could not update visitor counter." });
  }
}
