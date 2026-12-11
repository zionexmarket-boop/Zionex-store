// Required Vercel environment variables (either pair):
// KV_REST_API_URL & KV_REST_API_TOKEN
// or
// UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN
//
// This counts page visits (page loads), not verified unique human visitors.

async function redisPipeline(baseUrl, token, commands) {
  const endpoint = `${baseUrl.replace(/\/+$/, "")}/pipeline`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(commands)
  });

  const data = await response.json();

  if (!response.ok || data.error) {
    throw new Error(data.error || `Upstash request failed: ${response.status}`);
  }

  if (!Array.isArray(data)) {
    throw new Error("Unexpected Upstash pipeline response format.");
  }

  for (const item of data) {
    if (item && item.error) {
      throw new Error(item.error);
    }
  }

  return data.map((item) => item.result);
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const token =
    process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!url || !token) {
    return res.status(500).json({
      error: "Database environment variables are missing in Vercel."
    });
  }

  try {
    const date = new Date().toISOString().slice(0, 10);
    const dailyKey = `zionex:visits:day:${date}`;
    const totalKey = "zionex:visits:total";

    const [today, total] = await redisPipeline(url, token, [
      ["INCR", dailyKey],
      ["INCR", totalKey],
      ["EXPIRE", dailyKey, 259200]
    ]);

    return res.status(200).json({
      today: Number(today),
      total: Number(total)
    });
  } catch (error) {
    console.error("Upstash visitor counter error:", error);
    return res.status(500).json({ error: "Could not update visitor counter." });
  }
}
