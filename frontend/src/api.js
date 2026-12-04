import axios from "axios";
import { logout } from "./features/authSlice";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Called once from main.jsx. If the token expires, log the user out automatically.
export function setupInterceptors(store) {
  api.interceptors.response.use(
    (response) => response,
    (error) => {
      const isAuthRoute = error.config?.url?.startsWith("/auth/");
      if (error.response?.status === 401 && !isAuthRoute && store.getState().auth.user) {
        store.dispatch(logout());
      }
      return Promise.reject(error);
    },
  );
}

export default api;
