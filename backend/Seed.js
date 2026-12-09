import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import connectDB from "./db.js";
import User from "./models/User.js";
import Restaurant from "./models/Restaurant.js";

await connectDB();

const adminEmail = "admin@crave.com";
const existingAdmin = await User.findOne({ email: adminEmail });
const resetAdmin = process.argv.includes("--reset-admin");
if (!existingAdmin) {
  await User.create({
    name: "Admin",
    email: adminEmail,
    password: await bcrypt.hash("admin123", 12),
    role: "admin",
    points: 500,
  });
  console.log("Created demo admin: admin@crave.com / admin123");
} else if (resetAdmin) {
  existingAdmin.password = await bcrypt.hash("admin123", 12);
  await existingAdmin.save();
  console.log("Reset demo admin password: admin@crave.com / admin123");
} else {
  console.log("Admin account already exists; its password was left unchanged.");
}

const restaurants = [
  { slug: "the-food-hub", name: "The Food Hub", cuisine: "North Indian, Continental", rating: 4.6, etaMins: 30, priceForTwo: 200, menu: [
    { name: "Paneer Tikka", price: 260, veg: true }, { name: "Butter Chicken", price: 340, veg: false },
    { name: "Creamy White Pasta", price: 320, veg: true }, { name: "Classic Burger", price: 240, veg: false } ] },
  { slug: "pizza-paradise", name: "Pizza Paradise", cuisine: "Pizza, Italian", rating: 4.5, etaMins: 25, priceForTwo: 300, menu: [
    { name: "Margherita Pizza", price: 320, veg: true }, { name: "Farmhouse Pizza", price: 380, veg: true },
    { name: "Pepperoni Pizza", price: 420, veg: false }, { name: "Tiramisu", price: 190, veg: true } ] },
  { slug: "spice-garden", name: "Spice Garden", cuisine: "Indian, Chinese", rating: 4.7, etaMins: 35, priceForTwo: 250, menu: [
    { name: "Paneer Butter Masala", price: 260, veg: true }, { name: "Chicken Biryani", price: 320, veg: false },
    { name: "Chilli Paneer", price: 240, veg: true }, { name: "Veg Hakka Noodles", price: 180, veg: true } ] },
];

for (const restaurant of restaurants) {
  await Restaurant.updateOne(
    { slug: restaurant.slug },
    { $set: restaurant },
    { upsert: true, runValidators: true },
  );
}

console.log("Demo restaurant data is ready.");
await mongoose.disconnect();