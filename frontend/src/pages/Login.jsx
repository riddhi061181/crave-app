import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../services/api.js";
import { useApp } from "../context/AppContext.jsx";
import { STEPS, label } from "../services/helpers.js";

export default function Login() {
  const { login } = useApp(); const nav = useNavigate();
  const [mode, setMode] = useState("login"), [f, setF] = useState({ name: "", email: "", password: "" }), [err, setErr] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    try { login(await api(`/auth/${mode === "login" ? "login" : "register"}`, { method: "POST", body: f })); nav("/"); } catch (x) { setErr(x.message); }
  };
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  return (
    <form onSubmit={submit} className="form">
      <h2>{mode === "login" ? "Log in" : "Create account"}</h2>
      {mode === "register" && <input placeholder="Name" value={f.name} onChange={set("name")} />}
      <input type="email" placeholder="Email" value={f.email} onChange={set("email")} />
      <input type="password" placeholder="Password" value={f.password} onChange={set("password")} />
      {err && <p className="err">{err}</p>}
      <button className="primary">{mode === "login" ? "Log in" : "Sign up"}</button>
      <button type="button" className="link" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "New here? Create an account" : "Have an account? Log in"}</button>
    </form>
  );
}