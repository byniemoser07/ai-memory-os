const hits = new Map();
let day = new Date().toISOString().slice(0, 10), spent = 0;
const COST = { "/ingest": 900, "/query": 450, "/chat": 1300 };
const CAP = Number(process.env.DAILY_TOKEN_CAP) || 90000;
const PER_MIN = Number(process.env.RATE_PER_MIN) || 12;
export function guard(req, res, next) {
  if (req.method !== "POST" || process.env.GUARD === "off") return next();
  const b = req.body || {};
  const text = b.text ?? b.question ?? b.message ?? "";
  if (typeof text === "string" && text.length > 400)
    return res.status(400).json({ error: "Input is limited to 400 characters in the public demo." });
  const now = Date.now();
  if (hits.size > 5000) hits.clear();
  const recent = (hits.get(req.ip) || []).filter((t) => now - t < 60000);
  if (recent.length >= PER_MIN) return res.status(429).json({ error: "Too many requests. Please wait a minute." });
  recent.push(now); hits.set(req.ip, recent);
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) { day = today; spent = 0; }
  if (spent >= CAP) return res.status(429).json({ error: "The public demo has reached its daily limit. Please try again tomorrow." });
  spent += COST[req.path] || 500;
  next();
}
