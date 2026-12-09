import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import connectDB from "./db.js";
import User from "./models/User.js";
import Restaurant from "./models/Restaurant.js";
import Order from "./models/Order.js";
import Reservation from "./models/Reservation.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL || true }));
app.use(express.json({ limit: "100kb" }));

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

function publicUser(user) {
  return {
    id: String(user._id),
    name: user.name,
    email: user.email,
    role: user.role,
    points: user.points,
  };
}

function createToken(user) {
  return jwt.sign({ sub: String(user._id) }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

const auth = asyncRoute(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme !== "Bearer" || !token) {
    return res.status(401).json({ error: "Please log in" });
  }

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: "Your session has expired. Please log in again." });
  }

  const user = await User.findById(payload.sub).select("name email role points");
  if (!user) return res.status(401).json({ error: "Please log in" });
  req.user = user;
  next();
});

const adminOnly = (req, res, next) => {
  if (req.user.role !== "admin") return res.status(403).json({ error: "Admin access required" });
  next();
};

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", database: mongoose.connection.readyState === 1 ? "connected" : "disconnected" });
});

app.post("/api/auth/register", asyncRoute(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  if (!name || !email || !password) {
    return res.status(400).json({ error: "Name, email and password are required" });
  }
  if (password.length < 8) return res.status(400).json({ error: "Password must be at least 8 characters" });

  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
  });
  res.status(201).json({ token: createToken(user), user: publicUser(user) });
}));

app.post("/api/auth/login", asyncRoute(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ error: "Invalid email or password" });
  }
  res.json({ token: createToken(user), user: publicUser(user) });
}));

app.get("/api/auth/me", auth, (req, res) => res.json(publicUser(req.user)));

app.get("/api/restaurants", asyncRoute(async (req, res) => {
  const restaurants = await Restaurant.find()
    .select("slug name cuisine rating etaMins priceForTwo")
    .sort({ name: 1, slug: -1, createdAt: -1 })
    .lean();
  const uniqueRestaurants = new Map();
  for (const restaurant of restaurants) {
    const key = restaurant.name.trim().toLowerCase();
    if (!uniqueRestaurants.has(key) || restaurant.slug) uniqueRestaurants.set(key, restaurant);
  }
  res.json([...uniqueRestaurants.values()].map(({ slug, ...restaurant }) => restaurant));
}));

app.get("/api/restaurants/:id", asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(404).json({ error: "Restaurant not found" });
  }
  const restaurant = await Restaurant.findById(req.params.id).lean();
  if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });
  res.json(restaurant);
}));

app.post("/api/orders", auth, asyncRoute(async (req, res) => {
  const { restaurantId, items, promo, usePoints, splitWays } = req.body;
  if (!mongoose.isValidObjectId(restaurantId) || !Array.isArray(items) || !items.length) {
    return res.status(400).json({ error: "Choose a restaurant and add at least one item" });
  }

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });
  const orderItems = [];
  for (const item of items) {
    const menuItem = restaurant.menu.id(item.menuId);
    const qty = Number(item.qty);
    if (!menuItem || !Number.isInteger(qty) || qty < 1 || qty > 99) {
      return res.status(400).json({ error: "Your cart contains an invalid menu item or quantity" });
    }
    orderItems.push({ menuId: menuItem._id, name: menuItem.name, price: menuItem.price, qty });
  }

  const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.qty, 0);
  const normalizedPromo = String(promo || "").trim().toUpperCase();
  const discount = normalizedPromo === "CRAVE10" ? Math.round(subtotal * 0.1) : 0;
  const deliveryFee = normalizedPromo === "FREESHIP" ? 0 : 40;
  const pointsUsed = usePoints ? Math.min(req.user.points, 200) : 0;
  const total = Math.max(0, subtotal - discount - pointsUsed + deliveryFee);
  const ways = Number(splitWays);
  const order = await Order.create({
    user: req.user._id,
    restaurant: restaurant._id,
    items: orderItems,
    subtotal,
    discount,
    pointsUsed,
    deliveryFee,
    splitWays: Number.isInteger(ways) ? Math.min(10, Math.max(1, ways)) : 1,
    total,
  });

  req.user.points = Math.max(0, req.user.points - pointsUsed) + 20;
  await req.user.save();
  await order.populate([
    { path: "restaurant" },
    { path: "user", select: "name email" },
  ]);
  res.status(201).json({ order, points: req.user.points });
}));

app.get("/api/orders/mine", auth, asyncRoute(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .populate("restaurant", "name")
    .sort({ createdAt: -1 })
    .lean();
  res.json(orders);
}));

app.get("/api/orders/:id", auth, asyncRoute(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Order not found" });
  const order = await Order.findById(req.params.id)
    .populate("restaurant")
    .populate("user", "name email")
    .lean();
  if (!order) return res.status(404).json({ error: "Order not found" });
  if (req.user.role !== "admin" && String(order.user._id) !== String(req.user._id)) {
    return res.status(403).json({ error: "Access denied" });
  }
  res.json(order);
}));

app.get("/api/admin/orders", auth, adminOnly, asyncRoute(async (req, res) => {
  const orders = await Order.find()
    .populate("restaurant", "name")
    .populate("user", "name email")
    .sort({ createdAt: -1 })
    .lean();
  res.json(orders);
}));

app.patch("/api/admin/orders/:id", auth, adminOnly, asyncRoute(async (req, res) => {
  const statuses = ["placed", "preparing", "out_for_delivery", "delivered"];
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(404).json({ error: "Order not found" });
  if (!statuses.includes(req.body.status)) return res.status(400).json({ error: "Invalid order status" });
  const order = await Order.findByIdAndUpdate(
    req.params.id,
    { status: req.body.status },
    { new: true, runValidators: true },
  ).populate("restaurant", "name").populate("user", "name email");
  if (!order) return res.status(404).json({ error: "Order not found" });
  res.json(order);
}));

app.post("/api/reservations", asyncRoute(async (req, res) => {
  const { restaurantId, name, date, time, guests } = req.body;
  if (!mongoose.isValidObjectId(restaurantId)) {
    return res.status(400).json({ error: "Choose a restaurant for your reservation" });
  }
  const restaurant = await Restaurant.findById(restaurantId).select("name");
  if (!restaurant) return res.status(404).json({ error: "Restaurant not found" });

  const reservationDate = new Date(`${date}T00:00:00.000Z`);
  const guestCount = Number(guests);
  if (!name?.trim() || Number.isNaN(reservationDate.getTime()) || reservationDate.toISOString().slice(0, 10) !== date) {
    return res.status(400).json({ error: "Enter a valid name and reservation date" });
  }
  if (reservationDate < new Date(new Date().toISOString().slice(0, 10))) {
    return res.status(400).json({ error: "Reservation date cannot be in the past" });
  }
  if (!/^(12|13|14|17|18|19|20|21):00$/.test(time) || !Number.isInteger(guestCount) || guestCount < 1 || guestCount > 8) {
    return res.status(400).json({ error: "Choose an available time and a party size from 1 to 8" });
  }

  const reservation = await Reservation.create({
    restaurant: restaurant._id,
    name: name.trim(),
    date: reservationDate,
    time,
    guests: guestCount,
  });
  res.status(201).json({
    reservation: {
      _id: reservation._id,
      confirmationCode: String(reservation._id).slice(-6).toUpperCase(),
      restaurantName: restaurant.name,
      name: reservation.name,
      date: date,
      time: reservation.time,
      guests: reservation.guests,
      status: reservation.status,
    },
  });
}));

app.get("/api/ai/recommend", (req, res) => {
  res.json({ recommendations: ["Creamy White Pasta", "Paneer Tikka", "Chicken Biryani"] });
});

app.post("/api/ai/chat", (req, res) => {
  const message = String(req.body.message || "").toLowerCase();
  let reply = "I can help with orders, promo codes, loyalty points, and bill splitting.";
  if (message.includes("track") || message.includes("order")) reply = "Open My orders to follow your latest order in real time.";
  if (message.includes("promo") || message.includes("discount")) reply = "Try CRAVE10 for 10% off or FREESHIP for free delivery.";
  if (message.includes("point")) reply = "Earn 20 points after every order and redeem up to 200 points at checkout.";
  if (message.includes("split")) reply = "Set the number of people at checkout to calculate each person's share.";
  res.json({ reply });
});

app.get("/api/ai/forecast", auth, adminOnly, asyncRoute(async (req, res) => {
  const result = await Order.aggregate([
    { $group: { _id: null, average: { $avg: "$total" } } },
  ]);
  const average = Math.round(result[0]?.average || 0);
  const forecast = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() + index + 1);
    return { date: date.toISOString().slice(0, 10), revenue: average };
  });
  res.json({ forecast });
}));

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  if (err?.code === 11000) return res.status(409).json({ error: "An account already exists for this email" });
  if (err?.name === "ValidationError") return res.status(400).json({ error: err.message });
  console.error("API request failed:", err);
  res.status(500).json({ error: "A server error occurred" });
});

const port = process.env.PORT || 5000;
connectDB()
  .then(() => {
    const server = app.listen(port, () => console.log(`Crave backend running at http://localhost:${port}`));
    server.on("error", (error) => {
      console.error(`Could not listen on port ${port}: ${error.message}`);
      mongoose.disconnect().catch((disconnectError) => {
        console.error("Could not disconnect from MongoDB:", disconnectError.message);
      });
      process.exitCode = 1;
    });
  })
  .catch((error) => {
    console.error("Could not start backend:", error.message);
    process.exitCode = 1;
  });
