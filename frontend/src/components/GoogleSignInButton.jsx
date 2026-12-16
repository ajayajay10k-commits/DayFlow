import { useEffect, useState } from "react";
import { GoogleLogin, GoogleOAuthProvider } from "@react-oauth/google";
import { apiAvailable, apiRequest } from "../services/api";

export default function GoogleSignInButton({ onSuccess, onError }) {
  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
  const [buttonWidth, setButtonWidth] = useState(360);
  const [oauthStatus, setOauthStatus] = useState(clientId ? "checking" : "missing");

  useEffect(() => {
    const updateButtonWidth = () => {
      setButtonWidth(Math.min(360, Math.max(200, window.innerWidth - 112)));
    };
    updateButtonWidth();
    window.addEventListener("resize", updateButtonWidth);
    return () => window.removeEventListener("resize", updateButtonWidth);
  }, []);

  useEffect(() => {
    if (!clientId || !apiAvailable()) {
      setOauthStatus(clientId ? "unavailable" : "missing");
      return undefined;
    }

    let active = true;
    const query = new URLSearchParams({ clientId });
    setOauthStatus("checking");
    apiRequest(`/auth/google/status?${query}`)
      .then(({ enabled }) => {
        if (active) setOauthStatus(enabled ? "ready" : "unavailable");
      })
      .catch(() => {
        if (active) setOauthStatus("unavailable");
      });

    return () => {
      active = false;
    };
  }, [clientId]);

  if (!clientId || oauthStatus !== "ready") {
    return (
      <div className="google-signin">
        <button
          type="button"
          className="google-button"
          disabled
          title="Google sign-in requires complete server configuration"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.1A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.1V7.06H2.15A11 11 0 0 0 1 12c0 1.78.43 3.46 1.15 4.94z" />
            <path fill="#EA4335" d="M12 5.37c1.62 0 3.06.56 4.21 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9z" />
          </svg>
          Continue with Google
        </button>
        <p className="google-signin-note" aria-live="polite">
          {oauthStatus === "checking"
            ? "Checking Google sign-in configuration..."
            : "Google sign-in needs a matching client ID and a connected database."}
        </p>
      </div>
    );
  }

  return (
    <div className="google-signin google-signin-configured">
      <GoogleOAuthProvider clientId={clientId}>
        <GoogleLogin
          onSuccess={(response) => {
            if (!response.credential) {
              onError("Google did not return a sign-in credential.");
              return;
            }
            void onSuccess(response.credential);
          }}
          onError={() => onError("Google sign-in could not be completed. Please try again.")}
          theme="outline"
          size="large"
          shape="rectangular"
          text="continue_with"
          width={buttonWidth}
        />
      </GoogleOAuthProvider>
    </div>
  );
}
