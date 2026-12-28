import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Register() {
  const [form, setForm] = useState({ name:"", email:"", phone:"", address:"", password:"" });
  const [error,setError]=useState(""); const [loading,setLoading]=useState(false);
  const { register }=useAuth(); const navigate=useNavigate();
  const submit=async e=>{e.preventDefault();setLoading(true);setError("");try{await register(form);navigate("/dashboard");}catch(x){setError(x.message);}finally{setLoading(false);} };
  return <div className="auth-page"><form className="auth-card" onSubmit={submit}><h1>Create citizen account</h1>{error&&<div className="alert error">{error}</div>}<label>Name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Email<input type="email" required value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Phone<input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label>Address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label>Password<input type="password" minLength="8" required value={form.password} onChange={e=>setForm({...form,password:e.target.value})}/></label><button className="button" disabled={loading}>{loading?"Creating...":"Register"}</button><p><Link to="/login">Already registered? Sign in</Link></p></form></div>;
}
