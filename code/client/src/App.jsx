import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import Complaints from "./pages/Complaints";
import ComplaintForm from "./pages/ComplaintForm";
import ComplaintDetail from "./pages/ComplaintDetail";
import AdminUsers from "./pages/AdminUsers";
import AdminDepartments from "./pages/AdminDepartments";
import Notifications from "./pages/Notifications";

function Protected({ children }) {
  const { user } = useAuth();
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return <Routes>
    <Route path="/" element={<Landing />} />
    <Route path="/login" element={<Login />} />
    <Route path="/register" element={<Register />} />
    <Route element={<Protected><Layout /></Protected>}>
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/complaints" element={<Complaints />} />
      <Route path="/complaints/new" element={<ComplaintForm />} />
      <Route path="/complaints/:id" element={<ComplaintDetail />} />
      <Route path="/tasks" element={<Complaints />} />
      <Route path="/notifications" element={<Notifications />} />
      <Route path="/admin/users" element={<AdminUsers />} />
      <Route path="/admin/departments" element={<AdminDepartments />} />
    </Route>
    <Route path="*" element={<Navigate to="/" />} />
  </Routes>;
}
