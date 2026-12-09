import mongoose from "mongoose";

const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  veg: { type: Boolean, default: true },
});

const restaurantSchema = new mongoose.Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, required: true, trim: true },
  cuisine: { type: String, required: true, trim: true },
  rating: { type: Number, required: true, min: 0, max: 5 },
  etaMins: { type: Number, required: true, min: 1 },
  priceForTwo: { type: Number, default: 200, min: 0 },
  menu: { type: [menuItemSchema], default: [] },
}, { timestamps: true });

export default mongoose.models.Restaurant || mongoose.model("Restaurant", restaurantSchema);
