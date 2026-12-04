import { Link } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { removeFromCart, updateQuantity, selectCartTotal } from "../features/cartSlice";
import { money } from "../utils/helpers";

export default function Cart() {
  const items = useSelector((state) => state.cart.items);
  const total = useSelector(selectCartTotal);
  const dispatch = useDispatch();

  return (
    <div className="store-content">
      <title>Cart | Fresh Laundry</title>
      <h1>Shopping Cart</h1>

      {items.length === 0 ? (
        <>
          <p>Your cart is empty.</p>
          <Link to="/">Browse Services</Link>
        </>
      ) : (
        <>
          {items.map((item) => (
            <div className="cart-item" key={item.id}>
              <div>
                <h3>{item.name}</h3>
                <p>{money(item.price)}</p>
              </div>

              <div className="quantity-controls">
                <button onClick={() => dispatch(updateQuantity({ id: item.id, quantity: item.quantity - 1 }))}>
                  -
                </button>
                <span>{item.quantity}</span>
                <button onClick={() => dispatch(updateQuantity({ id: item.id, quantity: item.quantity + 1 }))}>
                  +
                </button>
              </div>

              <button className="remove-button" onClick={() => dispatch(removeFromCart(item.id))}>
                Remove
              </button>
            </div>
          ))}

          <h2>Total: {money(total)}</h2>

          <Link to="/checkout" className="shop-button">
            Proceed to Checkout
          </Link>
        </>
      )}

      <p>
        <Link to="/">Continue Shopping</Link>
      </p>
    </div>
  );
}
