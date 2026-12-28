import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const links = [{ to: "/dashboard", label: "Dashboard" }];
  if (user?.role === "Citizen") links.push({ to: "/complaints/new", label: "Submit Complaint" }, { to: "/complaints", label: "My Complaints" });
  if (user?.role === "Municipal Officer") links.push({ to: "/complaints", label: "Verify & Assign" });
  if (user?.role === "Field Worker") links.push({ to: "/tasks", label: "Assigned Tasks" });
  if (user?.role === "Administrator") links.push({ to: "/admin/users", label: "Users" }, { to: "/admin/departments", label: "Departments" });
  links.push({ to: "/notifications", label: "Notifications" });
  return (
    <div className="app-shell">
      <aside className="sidebar"><div className="brand"><span>MC</span><b>Municipal Portal</b></div><nav>{links.map(link => <NavLink key={link.to} to={link.to}>{link.label}</NavLink>)}</nav></aside>
      <main><header className="topbar"><strong>{user?.role}</strong><button className="link-button" onClick={() => { logout(); navigate("/login"); }}>Logout</button></header><div className="content"><Outlet /></div></main>
    </div>
  );
}
