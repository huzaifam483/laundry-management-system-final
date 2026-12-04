import { useActionState, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { checkoutOrder } from "../features/ordersSlice";
import { clearCart, selectCartTotal } from "../features/cartSlice";
import { money } from "../utils/helpers";

export default function Checkout() {
  const items = useSelector((state) => state.cart.items);
  const total = useSelector(selectCartTotal);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [payment, setPayment] = useState("Cash");

  const [state, formAction, isPending] = useActionState(
    async (_previous, formData) => {
      const values = {
        delivery_address: formData.get("address"),
        delivery_phone: formData.get("phone"),
      };

      try {
        const result = await dispatch(
          checkoutOrder({
            items: items.map((i) => ({ service_id: i.id, quantity: i.quantity })),
            payment_method: payment,
            ...values,
          }),
        ).unwrap();

        dispatch(clearCart());
        toast.success(`Order #${result.order_id} placed successfully`);
        navigate(`/orders/${result.order_id}`);
        return { error: null, ...values };
      } catch (message) {
        toast.error(message);
        return { error: message, ...values };
      }
    },
    { error: null, delivery_address: "", delivery_phone: "" },
  );

  if (items.length === 0) {
    return (
      <div className="store-content">
        <h1>Checkout</h1>
        <p>Your cart is empty.</p>
        <Link to="/">Browse Services</Link>
      </div>
    );
  }

  return (
    <div className="store-content">
      <title>Checkout | Fresh Laundry</title>
      <h1>Checkout</h1>

      <h2>Order Summary</h2>
      {items.map((item) => (
        <p key={item.id}>
          {item.name} × {item.quantity} — {money(Number(item.price) * item.quantity)}
        </p>
      ))}
      <h3>Total: {money(total)}</h3>

      <form className="checkout-form" action={formAction}>
        <h2>Delivery Details</h2>

        <label htmlFor="address">Delivery Address</label>
        <textarea
          id="address"
          name="address"
          defaultValue={state.delivery_address}
          placeholder="Enter your complete address"
          minLength={5}
          required
        />

        <label htmlFor="phone">Phone Number</label>
        <input id="phone" name="phone" defaultValue={state.delivery_phone} placeholder="03XXXXXXXXX" required />

        <h2>Payment Method</h2>

        <label className="payment-option">
          <input type="radio" checked={payment === "Cash"} onChange={() => setPayment("Cash")} />
          Cash on Delivery
        </label>

        <label className="payment-option">
          <input type="radio" checked={payment === "Online"} onChange={() => setPayment("Online")} />
          Online Payment (demo)
        </label>

        {payment === "Online" && (
          <div className="demo-payment">
            <p>
              This is a university project simulation. No card details are collected and no real
              payment is made. Your order will simply be marked as paid.
            </p>
          </div>
        )}

        {state.error && <p className="form-error">{state.error}</p>}

        <button type="submit" className="primary" disabled={isPending}>
          {isPending ? "Placing Order..." : "Place Order"}
        </button>
      </form>
    </div>
  );
}
