import { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

export default function ComplaintForm() {
  const [form,setForm]=useState({title:"",description:"",category:"Garbage",location:""});
  const [files,setFiles]=useState([]); const [error,setError]=useState(""); const [loading,setLoading]=useState(false);
  const navigate=useNavigate();
  const submit=async e=>{e.preventDefault();setLoading(true);setError("");const data=new FormData();Object.entries(form).forEach(([k,v])=>data.append(k,v));Array.from(files).forEach(f=>data.append("evidence",f));try{await api.post("/complaints",data,{headers:{"Content-Type":"multipart/form-data"}});navigate("/complaints");}catch(x){setError(x.message);}finally{setLoading(false);} };
  return <div className="form-layout"><div><p className="eyebrow">Citizen service</p><h1>Submit a complaint</h1><p>Provide accurate details so the municipal team can respond quickly.</p></div><form className="panel form" onSubmit={submit}>{error&&<div className="alert error">{error}</div>}<label>Title<input required maxLength="150" value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label><label>Description<textarea required maxLength="3000" rows="5" value={form.description} onChange={e=>setForm({...form,description:e.target.value})}/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{["Garbage","Road","Water","Drainage","Street Light","Other"].map(x=><option key={x}>{x}</option>)}</select></label><label>Location<input required value={form.location} onChange={e=>setForm({...form,location:e.target.value})}/></label><label>Supporting evidence (images or PDF)<input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" onChange={e=>setFiles(e.target.files)}/></label><button className="button" disabled={loading}>{loading?"Submitting...":"Submit Complaint"}</button></form></div>;
}
