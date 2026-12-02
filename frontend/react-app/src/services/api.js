import axios from "axios";

const api = axios.create({
  baseURL: "https://storvia-api.onrender.com/api",
  headers: { "Content-Type": "application/json" },
});

// ── Auth ──────────────────────────────────────────────
export const signup = (data) => api.post("/signup", data);
export const login = (data) => api.post("/login", data);

// ── Products ──────────────────────────────────────────
export const getProducts = (userEmail) =>
  api.get("/products", { params: { userEmail } });

export const createProduct = (data) => api.post("/products", data);

export const updateProduct = (id, data) => api.put(`/products/${id}`, data);

export const deleteProduct = (id, userEmail) =>
  api.delete(`/products/${id}`, { params: { userEmail } });

// ── Slots ─────────────────────────────────────────────
export const getSlots = (userEmail) =>
  api.get("/slots", { params: { userEmail } });

export const createSlots = (data) => api.post("/slots", data);

export const updateSlot = (id, data) => api.put(`/slots/${id}`, data);

export const deleteSlot = (id, userEmail) =>
  api.delete(`/slots/${id}`, { params: { userEmail } });

// ── Warehouses ────────────────────────────────────────
export const createWarehouse = (data) => api.post("/warehouses", data);

export default api;
