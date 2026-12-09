import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api.js";
import { useApp } from "../context/AppContext.jsx";
import { STEPS, label } from "../services/helpers.js";

export default function Cart() {
  const { user, cart, setCart, setUser } = useApp();
  const nav = useNavigate();
  const [promo, setPromo] = useState(""), [usePoints, setUsePoints] = useState(false), [split, setSplit] = useState(1), [err, setErr] = useState("");
  const sub = cart.items.reduce((s, i) => s + i.price * i.qty, 0);
  const setQty = (id, d) => setCart((c) => ({ ...c, items: c.items.map((i) => (i.menuId === id ? { ...i, qty: i.qty + d } : i)).filter((i) => i.qty > 0) }));
  const place = async () => {
    if (!user) return nav("/login");
    try {
      const { order, points } = await api("/orders", { method: "POST", body: { restaurantId: cart.restaurantId, items: cart.items, promo, usePoints, splitWays: split } });
      setUser({ ...user, points }); setCart({ restaurantId: null, items: [] }); nav(`/orders/${order._id}`);
    } catch (e) { setErr(e.message); }
  };
  if (!cart.items.length) return <p>Your cart is empty. <Link to="/">Pick a restaurant</Link></p>;
  return (<>
    <h2>Your cart</h2>
    {cart.items.map((i) => (
      <div key={i.menuId} className="row"><span>{i.name}</span>
        <span><button onClick={() => setQty(i.menuId, -1)}>−</button> {i.qty} <button onClick={() => setQty(i.menuId, 1)}>+</button> ₹{i.price * i.qty}</span></div>))}
    <div className="row"><span>Subtotal</span><b>₹{sub}</b></div>
    <input placeholder="Promo code (CRAVE10, FREESHIP)" value={promo} onChange={(e) => setPromo(e.target.value)} />
    {user?.points > 0 && <label className="chk"><input type="checkbox" checked={usePoints} onChange={(e) => setUsePoints(e.target.checked)} /> Use {user.points} loyalty points</label>}
    <label>Split between <input type="number" min="1" max="10" value={split} onChange={(e) => setSplit(+e.target.value)} className="num" /> people</label>
    <p className="muted">Final price, delivery fee and discounts are confirmed when you place the order.</p>
    {err && <p className="err">{err}</p>}
    <button className="primary" onClick={place}>Place order</button>
  </>);
}