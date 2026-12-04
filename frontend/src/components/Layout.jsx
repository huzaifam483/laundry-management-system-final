import { Link, Outlet, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { logout } from "../features/authSlice";
import ErrorBoundary from "./ErrorBoundary";

export default function Layout() {
  const user = useSelector((state) => state.auth.user);
  const cartCount = useSelector((state) => state.cart.items.length);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const isStaff = user && user.role !== "customer";

  const handleLogout = () => {
    dispatch(logout());
    toast.info("Logged out");
    navigate("/login");
  };

  return (
    <div className="shop-page">
      <nav className="shop-nav">
        <Link to="/" className="shop-logo">
          Fresh Laundry
        </Link>

        <div>
          <Link to="/">Home</Link>

          {isStaff && (
            <>
              <Link to="/dashboard">Dashboard</Link>
              <Link to="/orders">Orders</Link>
              <Link to="/customers">Customers</Link>
              {user.role === "admin" && <Link to="/services">Services</Link>}
            </>
          )}

          {!isStaff && <Link to="/cart">Cart ({cartCount})</Link>}
          {user?.role === "customer" && <Link to="/my-orders">My Orders</Link>}

          {user ? (
            <>
              <span className="nav-user">
                {user.name} ({user.role})
              </span>
              <button className="nav-button" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Login</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </div>
      </nav>

      <ErrorBoundary>
        <Outlet />
      </ErrorBoundary>
    </div>
  );
}
