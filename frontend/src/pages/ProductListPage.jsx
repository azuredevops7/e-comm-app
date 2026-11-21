import { useEffect, useState } from "react";
import ProductCard from "../components/products/ProductCard.jsx";
import { getProducts } from "../services/productService.js";
import { getErrorMessage } from "../services/api.js";

export default function ProductListPage() {
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getProducts(search)
      .then((data) => {
        if (active) {
          setProducts(data);
          setError("");
        }
      })
      .catch((requestError) => {
        if (active) setError(getErrorMessage(requestError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [search]);

  return (
    <section>
      <div className="page-heading">
        <div>
          <p className="eyebrow">Good finds, simple shopping</p>
          <h1>Shop products</h1>
        </div>
        <label className="search-field">
          <span className="sr-only">Search products by name</span>
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </div>
      {error && <p className="notice error">{error}</p>}
      {loading ? <p>Loading products...</p> : (
        products.length ? (
          <div className="product-grid">
            {products.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        ) : <p className="notice">No products found. Try another search.</p>
      )}
    </section>
  );
}
