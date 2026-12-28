import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const submit = async event => { event.preventDefault(); setLoading(true); setError(""); try { await login(form.email, form.password); navigate("/dashboard"); } catch (e) { setError(e.message); } finally { setLoading(false); } };
  return <div className="auth-page"><form className="auth-card" onSubmit={submit}><h1>Welcome back</h1>{error && <div className="alert error">{error}</div>}<label>Email<input type="email" required value={form.email} onChange={e => setForm({...form,email:e.target.value})}/></label><label>Password<input type="password" required value={form.password} onChange={e => setForm({...form,password:e.target.value})}/></label><button className="button" disabled={loading}>{loading ? "Signing in..." : "Sign in"}</button><p>New citizen? <Link to="/register">Create an account</Link></p></form></div>;
}
