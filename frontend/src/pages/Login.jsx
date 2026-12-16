import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import GoogleSignInButton from "../components/GoogleSignInButton";

export default function Login() {
  const { login, loginWithGoogle, authError } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    if (!form.email || !form.password) {
      setError("Enter a valid email and password.");
      return;
    }
    try {
      await login(form.email, form.password);
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const googleSignIn = async (credential) => {
    try {
      await loginWithGoogle(credential);
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <Link className="auth-brand" to="/login" aria-label="DayFlow home">
          <span className="logo-icon" aria-hidden="true">D</span>
          <span>dayFlow</span>
        </Link>
        <header className="auth-heading">
          <h1 id="auth-title">Welcome to DayFlow</h1>
          <p>Your journey to better habits starts here.</p>
        </header>

        <form className="auth-form" onSubmit={submit}>
          {authError && <div className="form-error" role="alert">{authError}</div>}
          {error && <div className="form-error" role="alert">{error}</div>}
          <div className="auth-field">
            <label htmlFor="login-email">Email address</label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              required
            />
          </div>
          <div className="auth-field">
            <div className="auth-label-row">
              <label htmlFor="login-password">Password</label>
              <button
                type="button"
                className="auth-text-button"
                onClick={() => setError("Password reset isn't available yet.")}
              >
                Forgot password?
              </button>
            </div>
            <div className="auth-password-input">
              <input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                required
              />
              <button
                type="button"
                className="auth-password-toggle"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((visible) => !visible)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          <button type="submit" className="primary-button auth-submit">Sign In</button>
        </form>

        <div className="auth-divider"><span>OR</span></div>
        <GoogleSignInButton onSuccess={googleSignIn} onError={setError} />
        <p className="auth-switch">
          New to DayFlow? <Link to="/register">Create an Account</Link>
        </p>
      </section>
    </main>
  );
}
