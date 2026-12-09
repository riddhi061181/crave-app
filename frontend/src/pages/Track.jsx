import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api.js";
import { useApp } from "../context/AppContext.jsx";
import { STEPS, label } from "../services/helpers.js";

export default function Track() {
  const { id } = useParams(); const [o, setO] = useState(null);
  useEffect(() => {
    const load = () => api(`/orders/${id}`).then(setO).catch(() => {});
    load(); const t = setInterval(load, 5000); return () => clearInterval(t);
  }, [id]);
  if (!o) return <p>Loading order…</p>;
  const at = STEPS.indexOf(o.status);
  return (<>
    <h2>{o.restaurant?.name}</h2>
    <ol className="steps">{STEPS.map((s, i) => <li key={s} className={i <= at ? "done" : ""}>{label(s)}</li>)}</ol>
    {o.items.map((i, k) => <div key={k} className="row"><span>{i.qty} × {i.name}</span><span>₹{i.price * i.qty}</span></div>)}
    <div className="row"><span>Discount + points</span><span>−₹{o.discount + o.pointsUsed}</span></div>
    <div className="row"><span>Delivery</span><span>₹{o.deliveryFee}</span></div>
    <div className="row"><b>Total</b><b>₹{o.total}</b></div>
    {o.splitWays > 1 && <p className="muted">Split {o.splitWays} ways: ₹{Math.ceil(o.total / o.splitWays)} each</p>}
  </>);
}