import { useActionState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { registerUser } from "../features/authSlice";

export default function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [state, formAction, isPending] = useActionState(
    async (_previous, formData) => {
      const values = { name: formData.get("name"), email: formData.get("email") };

      try {
        await dispatch(registerUser({ ...values, password: formData.get("password") })).unwrap();
        toast.success("Account created. Please login.");
        navigate("/login");
        return { error: null, ...values };
      } catch (message) {
        toast.error(message);
        return { error: message, ...values };
      }
    },
    { error: null, name: "", email: "" },
  );

  return (
    <div className="login-box">
      <title>Register | Fresh Laundry</title>
      <h1>Create Account</h1>

      <form action={formAction}>
        <input name="name" placeholder="Full name" defaultValue={state.name} minLength={2} required />
        <input name="email" type="email" placeholder="Email" defaultValue={state.email} required />
        <input name="password" type="password" placeholder="Password (min 6 characters)" minLength={6} required />

        {state.error && <p className="form-error">{state.error}</p>}

        <button className="primary" disabled={isPending}>
          {isPending ? "Creating account..." : "Register"}
        </button>
      </form>

      <p>
        Already registered? <Link to="/login">Login</Link>
      </p>
    </div>
  );
}
