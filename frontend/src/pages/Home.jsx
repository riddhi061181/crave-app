import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api.js";
import { getRecommendations } from "../services/aiService.js";
import { useApp } from "../context/AppContext.jsx";

const categories = [
  { name: "Pizza", icon: "🍕", match: /italian|pizza/i },
  { name: "Burger", icon: "🍔", match: /burger|american/i },
  { name: "Indian", icon: "🍛", match: /indian/i },
  { name: "Pasta", icon: "🍝", match: /italian|pasta/i },
  { name: "Chinese", icon: "🥡", match: /chinese/i },
  { name: "Desserts", icon: "🍰", match: /dessert|italian/i },
  { name: "Beverages", icon: "🥤", match: /beverage|drink/i },
  { name: "Healthy", icon: "🥗", match: /healthy|bowl/i },
];

const restaurantImages = [
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=85",
  "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=900&q=85",
];

const recommendedImage =
  "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?auto=format&fit=crop&w=600&q=85";

const reservationTimes = ["12:00", "13:00", "14:00", "17:00", "18:00", "19:00", "20:00", "21:00"];

function localDateValue() {
  const date = new Date();
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function loadFavorites() {
  try {
    const saved = JSON.parse(localStorage.getItem("crave-favorites") || "[]");
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  } catch {
    localStorage.removeItem("crave-favorites");
    return [];
  }
}

function ArrowIcon() {
  return <span aria-hidden="true">→</span>;
}

export default function Home() {
  const { user, setChatOpen, reservationOpen, setReservationOpen } = useApp();
  const [list, setList] = useState([]);
  const [recs, setRecs] = useState([]);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [favorites, setFavorites] = useState(loadFavorites);
  const [booking, setBooking] = useState({
    restaurantId: "",
    name: user?.name || "",
    date: localDateValue(),
    time: "19:00",
    guests: "2",
  });
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [bookingError, setBookingError] = useState("");
  const [savingReservation, setSavingReservation] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const loadRestaurants = () => {
    setLoading(true);
    setError("");
    api("/restaurants")
      .then(setList)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRestaurants();
    getRecommendations()
      .then((data) => setRecs(data.recommendations || []))
      .catch(() => setRecs([]));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem("crave-favorites", JSON.stringify(favorites));
    } catch (error) {
      console.error("Could not save favorites locally", error);
    }
  }, [favorites]);

  useEffect(() => {
    if (user?.name) setBooking((current) => ({ ...current, name: current.name || user.name }));
  }, [user]);

  useEffect(() => {
    if (!reservationOpen) return undefined;
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setReservationOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [reservationOpen, setReservationOpen]);

  const filteredRestaurants = useMemo(() => {
    const text = query.trim().toLowerCase();
    return list.filter((restaurant) => {
      const matchesText =
        !text ||
        `${restaurant.name} ${restaurant.cuisine}`.toLowerCase().includes(text);
      const selectedCategory = categories.find((item) => item.name === category);
      const matchesCategory =
        !selectedCategory || selectedCategory.match.test(restaurant.cuisine);
      return matchesText && matchesCategory;
    });
  }, [category, list, query]);

  const recommendation = recs[0];
  const recommendationRestaurant =
    list.find((restaurant) =>
      restaurant.cuisine.toLowerCase().includes("indian"),
    ) || list[0];

  const toggleFavorite = (id) => {
    setFavorites((current) =>
      current.includes(id)
        ? current.filter((favorite) => favorite !== id)
        : [...current, id],
    );
  };

  const submitReservation = async (event) => {
    event.preventDefault();
    setSavingReservation(true);
    setBookingError("");
    try {
      const { reservation } = await api("/reservations", {
        method: "POST",
        body: { ...booking, name: booking.name.trim(), guests: Number(booking.guests) },
      });
      setBookingSuccess(reservation);
    } catch (error) {
      setBookingError(error.message);
    } finally {
      setSavingReservation(false);
    }
  };

  return (
    <div className="home-page">
      <section className="home-hero">
        <div className="hero-copy">
          <span className="eyebrow"><span aria-hidden="true">✦</span> AI powered · Personalized for you</span>
          <h1>
            Good Food.
            <br />
            <span>Great Mood.</span>
          </h1>
          <p>Discover delicious meals, order online, and find your new favourite.</p>
          <form
            className="hero-search"
            onSubmit={(event) => {
              event.preventDefault();
              document.getElementById("restaurants")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            <label className="sr-only" htmlFor="food-search">Search food or restaurants</label>
            <span aria-hidden="true">⌕</span>
            <input
              id="food-search"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setCategory("");
              }}
              placeholder="Search for food or restaurants..."
            />
            <button type="submit">Search</button>
          </form>
          <div className="hero-actions">
            <a className="button-primary" href="#restaurants">Order food <ArrowIcon /></a>
            <button className="button-secondary" type="button" onClick={() => setReservationOpen(true)}>
              <span aria-hidden="true">▦</span> Book a table
            </button>
          </div>
        </div>
        <div className="hero-art" aria-label="A delicious burger with fries and a drink" role="img">
          <img
            src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1200&q=90"
            alt=""
          />
          <span className="hero-sticker">Eat<br />Happiness <b>♡</b></span>
        </div>
      </section>

      <section className="category-section" aria-labelledby="category-title">
        <div className="section-heading">
          <h2 id="category-title">Browse by category</h2>
          {category && (
            <button className="text-button" type="button" onClick={() => setCategory("")}>
              View all <ArrowIcon />
            </button>
          )}
        </div>
        <div className="category-list">
          {categories.map((item) => (
            <button
              className={`category-card${category === item.name ? " selected" : ""}`}
              key={item.name}
              type="button"
              aria-pressed={category === item.name}
              onClick={() => setCategory(category === item.name ? "" : item.name)}
            >
              <span aria-hidden="true">{item.icon}</span>
              {item.name}
            </button>
          ))}
          <button className="category-card more-category" type="button" onClick={() => setCategory("")}>
            <span aria-hidden="true">···</span>
            More
          </button>
        </div>
      </section>

      <section className="discovery-layout" id="restaurants" aria-labelledby="restaurants-title">
        <div className="restaurant-section">
          <div className="section-heading">
            <h2 id="restaurants-title">{query ? "Search results" : "Popular restaurants"}</h2>
            <span className="text-accent">{filteredRestaurants.length} places</span>
          </div>
          {loading && <p className="status-message">Finding your next favourite...</p>}
          {error && (
            <div className="status-message error-message" role="alert">
              <span>{error}. Check that the backend is running, then try again.</span>
              <button className="text-button" type="button" onClick={loadRestaurants}>Retry</button>
            </div>
          )}
          {!loading && !error && filteredRestaurants.length === 0 && (
            <div className="status-message">
              <span>No restaurants match this search yet.</span>
              <button className="text-button" type="button" onClick={() => { setCategory(""); setQuery(""); }}>Show all</button>
            </div>
          )}
          <div className="restaurant-grid">
            {filteredRestaurants.map((restaurant) => {
              const imageIndex = list.findIndex((item) => item._id === restaurant._id) % restaurantImages.length;
              const isFavorite = favorites.includes(restaurant._id);
              return (
                <article className="restaurant-card" key={restaurant._id}>
                  <Link className="restaurant-image" to={`/r/${restaurant._id}`} aria-label={`View ${restaurant.name} menu`}>
                    <img src={restaurantImages[imageIndex]} alt="" loading="lazy" />
                    <span className="rating-badge">★ {restaurant.rating}</span>
                  </Link>
                  <div className="restaurant-details">
                    <div className="restaurant-title-row">
                      <Link to={`/r/${restaurant._id}`} className="restaurant-name">{restaurant.name}</Link>
                      <button
                        className={`favorite-button${isFavorite ? " is-favorite" : ""}`}
                        type="button"
                        aria-label={isFavorite ? `Remove ${restaurant.name} from favorites` : `Add ${restaurant.name} to favorites`}
                        aria-pressed={isFavorite}
                        onClick={() => toggleFavorite(restaurant._id)}
                      >
                        {isFavorite ? "♥" : "♡"}
                      </button>
                    </div>
                    <p className="restaurant-cuisine">{restaurant.cuisine}</p>
                    <div className="restaurant-meta">
                      <span>◷ {restaurant.etaMins}–{restaurant.etaMins + 10} min</span>
                      <span>₹{restaurant.priceForTwo || 200} for two</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        <aside className="recommendation-card">
          <h2><span aria-hidden="true">✦</span> Your AI recommendation</h2>
          <div className="recommendation-content">
            <img src={recommendedImage} alt="" loading="lazy" />
            <div>
              <h3>{recommendation || "Chef's special"}</h3>
              <p className="recommendation-rating">★ 4.8 <span>· Loved by foodies</span></p>
              <p className="recommendation-description">Picked just for you. Give your next craving a delicious answer.</p>
              {recommendationRestaurant && (
                <Link className="recommendation-order" to={`/r/${recommendationRestaurant._id}`}>
                  Order now <ArrowIcon />
                </Link>
              )}
            </div>
          </div>
          {user && <p className="recommendation-footnote">Personalized for {user.name}</p>}
        </aside>
      </section>

      <section className="benefit-strip" aria-label="Why order with Crave">
        <div><span aria-hidden="true">🛵</span><p><b>Real-time</b><br />order tracking</p></div>
        <div><span aria-hidden="true">▦</span><p><b>Easy</b><br />online ordering</p></div>
        <div><span aria-hidden="true">✓</span><p><b>Secure</b><br />checkout</p></div>
        <div><span aria-hidden="true">☏</span><p><b>Friendly</b><br />AI assistance</p></div>
      </section>

      {reservationOpen && (
        <div
          className="modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setReservationOpen(false);
          }}
        >
          <section className="reservation-modal" role="dialog" aria-modal="true" aria-labelledby="reservation-title">
            <button className="modal-close" type="button" aria-label="Close reservations" onClick={() => setReservationOpen(false)}>×</button>
            {bookingSuccess ? (
              <div className="reservation-confirmation" role="status">
                <span className="confirmation-icon" aria-hidden="true">✓</span>
                <h2 id="reservation-title">Table requested!</h2>
                <p>
                  {bookingSuccess.restaurantName} · {bookingSuccess.date} at {bookingSuccess.time}
                  <br />
                  Table for {bookingSuccess.guests} · {bookingSuccess.name}
                </p>
                <p className="reservation-note">Request saved · Confirmation {bookingSuccess.confirmationCode}</p>
                <button className="reservation-submit" type="button" onClick={() => {
                  setBookingSuccess(null);
                  setReservationOpen(false);
                }}>Done</button>
              </div>
            ) : (
              <>
                <span className="reservation-kicker">A seat is waiting</span>
                <h2 id="reservation-title">Book a table</h2>
                <p className="reservation-intro">Choose a restaurant and a time that works for you.</p>
                <form className="reservation-form" onSubmit={submitReservation}>
                  <label>
                    Restaurant
                    <select
                      required
                      value={booking.restaurantId}
                      onChange={(event) => setBooking({ ...booking, restaurantId: event.target.value })}
                    >
                      <option value="" disabled>Select a restaurant</option>
                      {list.map((restaurant) => <option key={restaurant._id} value={restaurant._id}>{restaurant.name}</option>)}
                    </select>
                  </label>
                  <div className="reservation-fields">
                    <label>
                      Date
                      <input
                        type="date"
                        required
                        min={localDateValue()}
                        value={booking.date}
                        onChange={(event) => setBooking({ ...booking, date: event.target.value })}
                      />
                    </label>
                    <label>
                      Time
                      <select value={booking.time} onChange={(event) => setBooking({ ...booking, time: event.target.value })}>
                        {reservationTimes.map((time) => <option key={time} value={time}>{time}</option>)}
                      </select>
                    </label>
                  </div>
                  <div className="reservation-fields">
                    <label>
                      Guests
                      <select value={booking.guests} onChange={(event) => setBooking({ ...booking, guests: event.target.value })}>
                        {[1, 2, 3, 4, 5, 6, 7, 8].map((count) => <option key={count} value={count}>{count} {count === 1 ? "guest" : "guests"}</option>)}
                      </select>
                    </label>
                    <label>
                      Name
                      <input
                        required
                        maxLength="60"
                        value={booking.name}
                        onChange={(event) => setBooking({ ...booking, name: event.target.value })}
                        placeholder="Your name"
                      />
                    </label>
                  </div>
                  {bookingError && <p className="reservation-error" role="alert">{bookingError}</p>}
                  <button className="reservation-submit" type="submit" disabled={loading || savingReservation || !list.length}>
                    {savingReservation ? "Saving request..." : "Confirm table request"}
                  </button>
                  <p className="reservation-note">Your request is saved with the restaurant for confirmation.</p>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
