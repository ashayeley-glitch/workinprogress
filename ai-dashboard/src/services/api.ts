import axios from "axios";

const API = axios.create({
  baseURL: "http://localhost:3001/api/v1",
});

// attach JWT
API.interceptors.request.use((config: any) => {
  const token = localStorage.getItem("token");
  if (token) {
    if (config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

export const getUtilization = () => API.get("/utilization");
export const runOptimization = (data: any) =>
  API.post("/optimize", data);

export default API;
