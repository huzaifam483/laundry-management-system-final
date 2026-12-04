import { Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";
import ProtectedRoute from "./components/ProtectedRoute";

import StoreHome from "./pages/StoreHome";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import MyOrders from "./pages/MyOrders";
import OrderDetail from "./pages/OrderDetail";
import Dashboard from "./pages/Dashboard";
import Customers from "./pages/Customers";
import Services from "./pages/Services";
import Orders from "./pages/Orders";
import NotFound from "./pages/NotFound";

const STAFF = ["admin", "employee"];
const ANY_USER = ["admin", "employee", "customer"];

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Public */}
        <Route path="/" element={<StoreHome />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/cart" element={<Cart />} />

        {/* Customer only */}
        <Route path="/checkout" element={<ProtectedRoute roles={["customer"]}><Checkout /></ProtectedRoute>} />
        <Route path="/my-orders" element={<ProtectedRoute roles={["customer"]}><MyOrders /></ProtectedRoute>} />

        {/* Any logged-in user (the API only returns orders they are allowed to see) */}
        <Route path="/orders/:id" element={<ProtectedRoute roles={ANY_USER}><OrderDetail /></ProtectedRoute>} />

        {/* Staff: admin + employee */}
        <Route path="/dashboard" element={<ProtectedRoute roles={STAFF}><Dashboard /></ProtectedRoute>} />
        <Route path="/orders" element={<ProtectedRoute roles={STAFF}><Orders /></ProtectedRoute>} />
        <Route path="/customers" element={<ProtectedRoute roles={STAFF}><Customers /></ProtectedRoute>} />

        {/* Admin only */}
        <Route path="/services" element={<ProtectedRoute roles={["admin"]}><Services /></ProtectedRoute>} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
