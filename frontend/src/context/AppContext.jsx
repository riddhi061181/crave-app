import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api.js";

const Ctx = createContext();
export const useApp = () => useContext(Ctx);

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem("crave-cart") || "null");
    if (saved && Array.isArray(saved.items) && saved.items.every((item) =>
      item.menuId && typeof item.name === "string" && Number.isFinite(item.price) &&
      Number.isInteger(item.qty) && item.qty > 0
    )) return saved;
  } catch {
    localStorage.removeItem("crave-cart");
  }
  return { restaurantId: null, items: [] };
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState(loadCart);
  const [chatOpen, setChatOpen] = useState(false);
  const [reservationOpen, setReservationOpen] = useState(false);
  useEffect(() => {
    if (localStorage.getItem("token")) api("/auth/me").then(setUser).catch(() => localStorage.removeItem("token"));
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("crave-cart", JSON.stringify(cart));
    } catch (error) {
      console.error("Could not save cart locally", error);
    }
  }, [cart]);
  const login = ({ token, user }) => { localStorage.setItem("token", token); setUser(user); };
  const logout = () => { localStorage.removeItem("token"); setUser(null); };
  return <Ctx.Provider value={{
    user, setUser, login, logout, cart, setCart, chatOpen, setChatOpen,
    reservationOpen, setReservationOpen
  }}>{children}</Ctx.Provider>;
}