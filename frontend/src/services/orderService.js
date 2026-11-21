import api from "./api.js";

export const placeOrder = async (items) =>
  (await api.post("/orders", { items })).data;

export const getOrderHistory = async () => (await api.get("/orders/me")).data;
