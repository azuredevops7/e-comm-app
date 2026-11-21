import { Link } from "react-router-dom";
import { useCart } from "../../context/CartContext.jsx";

export default function ProductCard({ product }) {
  const { addItem } = useCart();

  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`} className="product-image-link">
        {product.imageUrl ? (
          <img className="product-image" src={product.imageUrl} alt={product.name} />
        ) : (
          <div className="product-placeholder" aria-hidden="true">No image</div>
        )}
      </Link>
      <div className="product-card-body">
        <h2><Link to={`/products/${product.id}`}>{product.name}</Link></h2>
        <p className="muted">{product.categoryName || "Everyday essentials"}</p>
        <div className="product-card-footer">
          <strong>${Number(product.price).toFixed(2)}</strong>
          <button onClick={() => addItem(product)} disabled={product.stockQuantity < 1}>
            {product.stockQuantity < 1 ? "Out of stock" : "Add to cart"}
          </button>
        </div>
      </div>
    </article>
  );
}
