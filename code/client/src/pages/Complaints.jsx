import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";

export default function Complaints() {
  const [items,setItems]=useState([]); const [error,setError]=useState("");
  useEffect(()=>{api.get("/complaints").then(r=>setItems(r.data.data)).catch(e=>setError(e.message));},[]);
  return <div><div className="page-heading"><div><p className="eyebrow">Complaints</p><h1>Complaint Overview</h1></div><Link className="button" to="/complaints/new">New Complaint</Link></div>{error&&<div className="alert error">{error}</div>}<div className="table-wrap"><table><thead><tr><th>ID</th><th>Title</th><th>Category</th><th>Status</th><th>Action</th></tr></thead><tbody>{items.map(c=><tr key={c._id}><td>{c.complaintId}</td><td>{c.title}</td><td>{c.category}</td><td><span className="status">{c.status}</span></td><td><Link to={`/complaints/${c._id}`}>View</Link></td></tr>)}</tbody></table>{!items.length&&!error&&<div className="empty">No complaints found.</div>}</div></div>;
}
