import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api.js";
import { useApp } from "../context/AppContext.jsx";
import { STEPS, label } from "../services/helpers.js";

export default function Menu() {
  const { id } = useParams();
  const { cart, setCart } = useApp();
  const [r, setR] = useState(null);
  useEffect(() => { api(`/restaurants/${id}`).then(setR); }, [id]);
  if (!r) return <p>Loading menu…</p>;
  const add = (m) => setCart((c) => {
    const items = c.restaurantId === r._id ? [...c.items] : [];
    const f = items.find((i) => i.menuId === m._id);
    f ? f.qty++ : items.push({ menuId: m._id, name: m.name, price: m.price, qty: 1 });
    return { restaurantId: r._id, items };
  });
  return (<>
    <h2>{r.name}</h2>
    {r.menu.map((m) => (
      <div key={m._id} className="row">
        <span><i className={m.veg ? "dot veg" : "dot nonveg"} /> {m.name}</span>
        <span>₹{m.price} <button onClick={() => add(m)}>Add</button></span>
      </div>))}
  </>);
}