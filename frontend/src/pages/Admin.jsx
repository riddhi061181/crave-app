import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api.js";
import { useApp } from "../context/AppContext.jsx";
import { getForecast } from "../services/aiService.js";
import { STEPS, label } from "../services/helpers.js";

export default function Admin() {
  const [list, setList] = useState([]), [fc, setFc] = useState(null);
  const load = () => api("/admin/orders").then(setList);
  useEffect(() => { load(); getForecast().then(setFc).catch(() => setFc(null)); }, []);
  const set = async (id, status) => { await api(`/admin/orders/${id}`, { method: "PATCH", body: { status } }); load(); };
  return (<><h2>Orders dashboard</h2>{fc?.forecast?.length > 0 && <p className="muted">Predicted revenue, next 7 days: {fc.forecast.map((f) => `${f.date.slice(5)}: ₹${f.revenue}`).join(" · ")}</p>}{list.map((o) => (
    <div key={o._id} className="row"><span>{o.restaurant?.name} · {o.user?.name} · ₹{o.total}</span>
      <select value={o.status} onChange={(e) => set(o._id, e.target.value)}>{STEPS.map((s) => <option key={s} value={s}>{label(s)}</option>)}</select></div>))}</>);
}