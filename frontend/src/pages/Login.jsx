import { useActionState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "react-toastify";
import { loginUser } from "../features/authSlice";

export default function Login() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const location = useLocation();

  // React 19: useActionState handles the form submit, pending state and error
  const [state, formAction, isPending] = useActionState(
    async (_previous, formData) => {
      const email = formData.get("email");

      try {
        const data = await dispatch(
          loginUser({ email, password: formData.get("password") }),
        ).unwrap();
        toast.success(`Welcome back, ${data.user.name}`);
        return { error: null, email };
      } catch (message) {
        toast.error(message);
        return { error: message, email };
      }
    },
    { error: null, email: "" },
  );

  // Already logged in (or just logged in): go to the right place
  if (user) {
    const home = user.role === "customer" ? "/my-orders" : "/dashboard";
    return <Navigate to={location.state?.from || home} replace />;
  }

  return (
    <div className="login-box">
      <title>Login | Fresh Laundry</title>
      <h1>Login</h1>

      <form action={formAction}>
        <input name="email" type="email" placeholder="Email" defaultValue={state.email} required />
        <input name="password" type="password" placeholder="Password" required />

        {state.error && <p className="form-error">{state.error}</p>}

        <button className="primary" disabled={isPending}>
          {isPending ? "Logging in..." : "Login"}
        </button>
      </form>

      <p>
        New customer? <Link to="/register">Create an account</Link>
      </p>
    </div>
  );
}
