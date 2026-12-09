import Order from "../models/Order.js";

const AI = () => process.env.AI_URL || "http://localhost:8000";
async function call(path, body) {
  const r = await fetch(`${AI()}${path}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error("AI service error");
  return r.json();
}
const guard = (fn) => async (req, res) => {
  try { res.json(await fn(req)); } catch { res.status(503).json({ error: "AI service is not running. Start ai-ml/app.py" }); }
};

export const recommend = guard(async (req) => {
  const all = await Order.find().select("user items.name").lean();
  const byUser = {};
  all.forEach((o) => (byUser[o.user] ||= []).push(...o.items.map((i) => i.name)));
  const mine = req.user ? byUser[req.user.id] || [] : [];
  return call("/recommend", { histories: Object.values(byUser), mine });
});

export const chat = guard(async (req) => {
  const last = req.user ? await Order.findOne({ user: req.user.id }).sort("-createdAt").populate("restaurant", "name") : null;
  return call("/chat", { message: req.body.message, lastOrder: last && { restaurant: last.restaurant?.name, status: last.status, total: last.total } });
});

export const sentiment = guard(async (req) => call("/sentiment", { text: req.body.text }));

export const forecast = guard(async () => {
  const rows = await Order.aggregate([{ $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } }, revenue: { $sum: "$total" } } }, { $sort: { _id: 1 } }]);
  return call("/predict", { dates: rows.map((r) => r._id), revenue: rows.map((r) => r.revenue) });
});