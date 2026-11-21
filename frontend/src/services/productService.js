import api from "./api.js";

export const getProducts = async (search = "") =>
  (await api.get("/products", { params: search ? { search } : {} })).data;

export const getProduct = async (id) => (await api.get(`/products/${id}`)).data;
export const createProduct = async (product) => (await api.post("/admin/products", product)).data;
export const updateProduct = async (id, product) =>
  (await api.put(`/admin/products/${id}`, product)).data;
export const deleteProduct = async (id) => api.delete(`/admin/products/${id}`);
