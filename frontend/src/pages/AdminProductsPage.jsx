import { useEffect, useState } from "react";
import {
  createProduct,
  deleteProduct,
  getProducts,
  updateProduct,
} from "../services/productService.js";
import { getErrorMessage } from "../services/api.js";

const emptyProduct = {
  name: "",
  description: "",
  price: "",
  stockQuantity: "",
  imageUrl: "",
  categoryId: "",
};

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState(emptyProduct);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  async function loadProducts() {
    setProducts(await getProducts());
  }

  useEffect(() => {
    loadProducts().catch((requestError) => setError(getErrorMessage(requestError)));
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    const product = {
      ...form,
      price: Number(form.price),
      stockQuantity: Number(form.stockQuantity),
      categoryId: form.categoryId ? Number(form.categoryId) : null,
    };
    try {
      if (editingId) await updateProduct(editingId, product);
      else await createProduct(product);
      setForm(emptyProduct);
      setEditingId(null);
      await loadProducts();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  function startEditing(product) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description || "",
      price: product.price,
      stockQuantity: product.stockQuantity,
      imageUrl: product.imageUrl || "",
      categoryId: product.categoryId || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(productId) {
    if (!window.confirm("Delete this product?")) return;
    setError("");
    try {
      await deleteProduct(productId);
      await loadProducts();
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    }
  }

  return (
    <section>
      <p className="eyebrow">Admin tools</p>
      <h1>Manage products</h1>
      <form className="form-card admin-form" onSubmit={handleSubmit}>
        <h2>{editingId ? "Edit product" : "Add a product"}</h2>
        {error && <p className="notice error">{error}</p>}
        <label>Name
          <input required maxLength="200" value={form.name}
            onChange={(event) => setForm({ ...form, name: event.target.value })} />
        </label>
        <label>Description
          <textarea value={form.description}
            onChange={(event) => setForm({ ...form, description: event.target.value })} />
        </label>
        <div className="form-row">
          <label>Price
            <input type="number" min="0" step="0.01" required value={form.price}
              onChange={(event) => setForm({ ...form, price: event.target.value })} />
          </label>
          <label>Stock quantity
            <input type="number" min="0" step="1" required value={form.stockQuantity}
              onChange={(event) => setForm({ ...form, stockQuantity: event.target.value })} />
          </label>
        </div>
        <label>Image URL
          <input type="url" value={form.imageUrl}
            onChange={(event) => setForm({ ...form, imageUrl: event.target.value })} />
        </label>
        <label>Category ID (optional)
          <input type="number" min="1" value={form.categoryId}
            onChange={(event) => setForm({ ...form, categoryId: event.target.value })} />
        </label>
        <div className="button-row">
          <button>{editingId ? "Save changes" : "Add product"}</button>
          {editingId && <button type="button" className="button-secondary" onClick={() => {
            setEditingId(null);
            setForm(emptyProduct);
          }}>Cancel edit</button>}
        </div>
      </form>

      <div className="admin-product-list">
        {products.map((product) => (
          <article className="admin-product-row" key={product.id}>
            <div>
              <strong>{product.name}</strong>
              <p className="muted">${Number(product.price).toFixed(2)} · Stock: {product.stockQuantity}</p>
            </div>
            <div className="button-row">
              <button className="button-secondary" onClick={() => startEditing(product)}>Edit</button>
              <button className="button-danger" onClick={() => handleDelete(product.id)}>Delete</button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
