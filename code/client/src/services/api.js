import axios from "axios";

const api = axios.create({ baseURL: "/api" });
api.interceptors.request.use(config => {
  const token = localStorage.getItem("mcms_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});
api.interceptors.response.use(response => response, error => {
  const message = error.response?.data?.message || "The server could not complete the request";
  return Promise.reject(new Error(message));
});
export default api;
