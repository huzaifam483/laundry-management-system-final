import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

// Not logged in -> login page. Wrong role -> back to home.
export default function ProtectedRoute({ children, roles }) {
  const user = useSelector((state) => state.auth.user);
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}
