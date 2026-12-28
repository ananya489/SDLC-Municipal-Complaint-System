import { useEffect, useState } from "react";
import api from "../services/api";
export default function AdminDepartments(){
 const [items,setItems]=useState([]);const [name,setName]=useState("");const [error,setError]=useState("");
 const load=()=>api.get("/admin/departments").then(r=>setItems(r.data.data)).catch(e=>setError(e.message));useEffect(()=>{load();},[]);
 const add=async e=>{e.preventDefault();try{await api.post("/admin/departments",{name});setName("");load();}catch(x){setError(x.message);}};
 return <div><div className="page-heading"><h1>Department Management</h1></div>{error&&<div className="alert error">{error}</div>}<form className="panel inline-form" onSubmit={add}><input aria-label="Department name" required placeholder="Department name" value={name} onChange={e=>setName(e.target.value)} /><button className="button">Add Department</button></form><div className="card-grid">{items.map(d=><article className="panel" key={d._id}><h3>{d.name}</h3><p>{d.description||"Municipal department"}</p><span className="status">{d.active?"Active":"Inactive"}</span></article>)}</div></div>;
}
