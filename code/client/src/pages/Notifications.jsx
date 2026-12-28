import { useEffect, useState } from "react";
import api from "../services/api";
export default function Notifications() {
 const [items,setItems]=useState([]);const [error,setError]=useState("");
 useEffect(()=>{api.get("/notifications").then(r=>setItems(r.data.data)).catch(e=>setError(e.message));},[]);
 const read=async()=>{await api.patch("/notifications/read");setItems(items.map(i=>({...i,read:true})));};
 return <div><div className="page-heading"><div><p className="eyebrow">Updates</p><h1>Notifications</h1></div><button className="button secondary" onClick={read}>Mark all read</button></div>{error&&<div className="alert error">{error}</div>}<div className="notification-list">{items.map(n=><article className={n.read?"":"unread"} key={n._id}><span>{n.type}</span><p>{n.message}</p><small>{new Date(n.createdAt).toLocaleString()}</small></article>)}</div></div>;
}
