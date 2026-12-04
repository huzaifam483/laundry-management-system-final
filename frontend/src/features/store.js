import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./authSlice";
import cartReducer from "./cartSlice";
import servicesReducer from "./servicesSlice";
import customersReducer from "./customersSlice";
import ordersReducer from "./ordersSlice";

export const store = configureStore({
  reducer: {
    auth: authReducer,
    cart: cartReducer,
    services: servicesReducer,
    customers: customersReducer,
    orders: ordersReducer,
  },
});

// Persist login and cart to localStorage (kept out of the reducers on purpose)
let last = {};
store.subscribe(() => {
  const { auth, cart } = store.getState();

  if (auth.user !== last.user || auth.token !== last.token) {
    if (auth.user && auth.token) {
      localStorage.setItem("user", JSON.stringify(auth.user));
      localStorage.setItem("token", auth.token);
    } else {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    }
  }

  if (cart.items !== last.cart) {
    localStorage.setItem("cart", JSON.stringify(cart.items));
  }

  last = { user: auth.user, token: auth.token, cart: cart.items };
});
