import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useApp } from "../context/AppContext";
import GoogleSignInButton from "../components/GoogleSignInButton";

export default function Login() {
  const { loginWithGoogle, enterGuestMode, authError } = useApp();
  const navigate = useNavigate();
  const [error, setError] = useState("");

  const googleSignIn = async (credential) => {
    try {
      await loginWithGoogle(credential);
      navigate("/dashboard");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const continueAsGuest = () => {
    enterGuestMode();
    navigate("/dashboard", { replace: true });
  };

  return (
    <main className="auth-page">
      <section className="auth-hero" aria-label="DayFlow introduction">
        <div className="auth-hero-brand">
          <img src="/favicon.png" alt="DayFlow" />
          <span>DayFlow</span>
        </div>
        <div>
          <p>SMALL HABITS. BIG CHANGES.</p>
          <h1>Dream it.<br />Plan it.<br /><span>Achieve it.</span></h1>
          <small>Turn your goals into better days — one small habit at a time.</small>
        </div>
      </section>
      <section className="auth-card" aria-labelledby="auth-title">
        <div className="auth-brand">
          <img src="/favicon.png" alt="DayFlow" />
          <span>DayFlow</span>
        </div>
        <header className="auth-heading">
          <h1 id="auth-title">Welcome back</h1>
          <p>Sign in with Google to continue building your best routine.</p>
        </header>
        {authError && <div className="form-error" role="alert">{authError}</div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        <GoogleSignInButton onSuccess={googleSignIn} onError={setError} />
        <button
          type="button"
          className="secondary-button auth-submit"
          onClick={continueAsGuest}
        >
          Continue Without Login
        </button>
        <p className="auth-security-note">
          Guest progress stays in this tab and disappears when the page is refreshed.
        </p>
        <p className="auth-switch">
          New to DayFlow? <Link to="/register">Create an account</Link>
        </p>
        <p className="auth-security-note">Secure Google authentication · No password needed</p>
      </section>
    </main>
  );
}
