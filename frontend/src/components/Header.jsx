import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext.jsx";

export default function Header() {
  const { user, logout, cart, setChatOpen, setReservationOpen } = useApp();
  const count = cart.items.reduce((s, i) => s + i.qty, 0);
  return (
    <header className="bar">
      <Link to="/" className="logo" aria-label="Crave home">
        <svg aria-hidden="true" viewBox="0 0 42 42">
          <path d="M21 5c-7 0-12 5-12 12v4a8 8 0 0 0 8 8h8a8 8 0 0 0 8-8v-4C33 10 28 5 21 5Z" />
          <path d="M21 12v22m-6-12 6 6 6-6m-15-6h5m9 0h5" />
        </svg>
        <span>Crave</span>
      </Link>
      <nav className="main-nav" aria-label="Main navigation">
        <Link to="/" className="nav-active">Home</Link>
        <Link to="/#restaurants">Restaurants</Link>
        <button className="nav-link" type="button" onClick={() => setReservationOpen(true)}>Reservations</button>
        <button className="nav-link" type="button" onClick={() => setChatOpen(true)}>AI Assistant</button>
        <Link to="/orders">Track order</Link>
      </nav>
      <div className="header-actions">
        <Link to="/cart" className="cart-link" aria-label={`Cart, ${count} items`}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M3 4h2l2.2 11.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 1.9-1.4L22 8H7" /><circle cx="10" cy="20" r="1" /><circle cx="18" cy="20" r="1" /></svg>
          <span className="cart-count">{count}</span>
        </Link>
        {user ? (
          <>
            <span className="pts">{user.points} pts</span>
            {user.role === "admin" && <Link to="/admin" className="dashboard-link">Dashboard</Link>}
            <button className="login-button" onClick={logout}>Log out</button>
          </>
        ) : (
          <Link to="/login" className="login-button">Log in / Sign up</Link>
        )}
      </div>
    </header>
  );
}