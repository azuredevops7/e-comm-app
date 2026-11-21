import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getProduct } from "../services/productService.js";
import { getErrorMessage } from "../services/api.js";
import { useCart } from "../context/CartContext.jsx";

export default function ProductDetailsPage() {
  const { id } = useParams();
  const { addItem } = useCart();
  const [product, setProduct] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getProduct(id)
      .then(setProduct)
      .catch((requestError) => setError(getErrorMessage(requestError)));
  }, [id]);

  if (error) return <p className="notice error">{error}</p>;
  if (!product) return <p>Loading product...</p>;

  return (
    <section className="detail-layout">
      <div>
        {product.imageUrl
          ? <img className="detail-image" src={product.imageUrl} alt={product.name} />
          : <div className="detail-image product-placeholder">No image</div>}
      </div>
      <div className="detail-copy">
        <Link to="/" className="back-link">← All products</Link>
        <p className="eyebrow">{product.categoryName || "Product"}</p>
        <h1>{product.name}</h1>
        <p>{product.description || "A useful addition to your everyday essentials."}</p>
        <p className="price-large">${Number(product.price).toFixed(2)}</p>
        <p className="muted">{product.stockQuantity} available</p>
        <button onClick={() => addItem(product)} disabled={product.stockQuantity < 1}>
          {product.stockQuantity < 1 ? "Out of stock" : "Add to cart"}
        </button>
      </div>
    </section>
  );
}
