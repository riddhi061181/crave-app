import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api.js";
import { useApp } from "../context/AppContext.jsx";
import { STEPS, label } from "../services/helpers.js";

export default function Orders() {
  const [list, setList] = useState([]);
  useEffect(() => { api("/orders/mine").then(setList); }, []);
  if (!list.length) return <p>No orders yet.</p>;
  return (<><h2>My orders</h2>{list.map((o) => (
    <Link key={o._id} to={`/orders/${o._id}`} className="row"><span>{o.restaurant?.name}</span><span>₹{o.total} · {label(o.status)}</span></Link>))}</>);
}