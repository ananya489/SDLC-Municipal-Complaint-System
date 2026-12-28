import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

export default function Dashboard() {
  const [stats,setStats]=useState(null); const [error,setError]=useState(""); const {user}=useAuth();
  useEffect(()=>{api.get("/dashboard").then(r=>setStats(r.data.data)).catch(e=>setError(e.message));},[]);
  if(error)return <div className="alert error">{error}</div>;
  if(!stats)return <div className="loading">Loading dashboard...</div>;
  const entries=Object.entries(stats).filter(([,v])=>typeof v==="number");
  return <div><div className="page-heading"><div><p className="eyebrow">{user?.role}</p><h1>Dashboard</h1></div></div><div className="stats-grid">{entries.map(([key,value])=><div className="stat-card" key={key}><span>{key.replace(/([A-Z])/g," $1")}</span><strong>{value}</strong></div>)}</div>{stats.recent&&<section><h2>Recent activity</h2><div className="table-wrap"><table><thead><tr><th>ID</th><th>Title</th><th>Status</th></tr></thead><tbody>{stats.recent.map(c=><tr key={c._id}><td>{c.complaintId}</td><td>{c.title}</td><td><span className="status">{c.status}</span></td></tr>)}</tbody></table></div></section>}</div>;
}
