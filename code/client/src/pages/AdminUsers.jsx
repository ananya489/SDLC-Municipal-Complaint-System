import { useEffect, useState } from "react";
import api from "../services/api";
export default function AdminUsers(){
 const [users,setUsers]=useState([]);const [error,setError]=useState("");
 const load=()=>api.get("/admin/users").then(r=>setUsers(r.data.data)).catch(e=>setError(e.message));
 useEffect(()=>{load();},[]);
 const toggle=async u=>{try{await api.patch(`/admin/users/${u._id}`,{active:!u.active});load();}catch(e){setError(e.message);} };
 return <div><div className="page-heading"><h1>User Management</h1></div>{error&&<div className="alert error">{error}</div>}<div className="table-wrap"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead><tbody>{users.map(u=><tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td>{u.role}</td><td>{u.active?"Active":"Inactive"}</td><td><button className="link-button" onClick={()=>toggle(u)}>{u.active?"Deactivate":"Activate"}</button></td></tr>)}</tbody></table></div></div>;
}
