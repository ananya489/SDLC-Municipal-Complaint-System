import { createContext, useContext, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem("mcms_user") || "null"));
  const login = async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("mcms_token", data.data.token);
    localStorage.setItem("mcms_user", JSON.stringify(data.data.user));
    setUser(data.data.user);
    return data.data.user;
  };
  const register = async payload => {
    const { data } = await api.post("/auth/register", payload);
    localStorage.setItem("mcms_token", data.data.token);
    localStorage.setItem("mcms_user", JSON.stringify(data.data.user));
    setUser(data.data.user);
  };
  const logout = () => {
    localStorage.removeItem("mcms_token");
    localStorage.removeItem("mcms_user");
    setUser(null);
  };
  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}
export const useAuth = () => useContext(AuthContext);
