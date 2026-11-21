import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useCart } from "../../context/CartContext.jsx";

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/");
  }

  return (
    <header className="site-header">
      <nav className="nav container" aria-label="Main navigation">
        <Link className="brand" to="/">Student Shop</Link>
        <div className="nav-links">
          <NavLink to="/">Products</NavLink>
          <NavLink to="/cart">Cart ({itemCount})</NavLink>
          {user && <NavLink to="/orders">My orders</NavLink>}
          {user?.role === "ADMIN" && <NavLink to="/admin/products">Manage products</NavLink>}
          {user ? (
            <button className="link-button" onClick={handleLogout}>Log out</button>
          ) : (
            <>
              <NavLink to="/login">Log in</NavLink>
              <NavLink to="/register">Register</NavLink>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
