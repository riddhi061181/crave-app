import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
  menuId: { type: mongoose.Schema.Types.ObjectId, required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  qty: { type: Number, required: true, min: 1 },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  restaurant: { type: mongoose.Schema.Types.ObjectId, ref: "Restaurant", required: true },
  items: { type: [orderItemSchema], required: true },
  status: {
    type: String,
    enum: ["placed", "preparing", "out_for_delivery", "delivered"],
    default: "placed",
  },
  subtotal: { type: Number, required: true, min: 0 },
  discount: { type: Number, default: 0, min: 0 },
  pointsUsed: { type: Number, default: 0, min: 0 },
  deliveryFee: { type: Number, default: 40, min: 0 },
  splitWays: { type: Number, default: 1, min: 1, max: 10 },
  total: { type: Number, required: true, min: 0 },
}, { timestamps: true });

export default mongoose.models.Order || mongoose.model("Order", orderSchema);
