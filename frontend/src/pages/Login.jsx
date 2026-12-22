
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, MessageCircle, Lock, Mail } from "lucide-react";
import { apiRequest, saveToken } from "../services/api";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      saveToken(data.token);

      navigate("/all-chats");
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-container">

        <section className="auth-visual">
          <div className="auth-brand">
            <div className="auth-brand-icon">
              <MessageCircle size={25} />
            </div>
            <span>Connectly</span>
          </div>

          <div className="auth-visual-content">
            <div className="auth-illustration">
              <div className="illustration-circle circle-one"></div>
              <div className="illustration-circle circle-two"></div>

              <div className="illustration-chat-card">
                <div className="illustration-avatar">A</div>
                <div className="illustration-lines">
                  <span></span>
                  <span></span>
                </div>
                <div className="illustration-dot"></div>
              </div>

              <div className="illustration-message message-one">
                Hey! How are you?
              </div>

              <div className="illustration-message message-two">
                Doing great! 😊
              </div>

              <div className="illustration-main-icon">
                <MessageCircle size={48} />
              </div>
            </div>

            <h1>Conversations that bring people closer.</h1>
            <p>
              Stay connected with your friends and teams.
              Share moments and make every conversation count.
            </p>
          </div>

          <div className="auth-visual-footer">
            © 2026 Connectly. All rights reserved.
          </div>
        </section>

        <section className="auth-form-section">
          <div className="auth-form-wrapper">

            <div className="auth-mobile-brand">
              <MessageCircle size={25} />
              <span>Connectly</span>
            </div>

            <div className="auth-heading">
              <span className="auth-eyebrow">WELCOME BACK</span>
              <h2>Sign in to your account</h2>
              <p>Enter your details to continue your conversations.</p>
            </div>

            <form className="auth-form" onSubmit={handleLogin}>
              <div className="auth-field">
                <label htmlFor="login-email">Email address</label>
                <div className="auth-input-wrapper">
                  <Mail size={19} />
                  <input
                    id="login-email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div className="auth-field">
                <label htmlFor="login-password">Password</label>
                <div className="auth-input-wrapper">
                  <Lock size={19} />
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              <div className="auth-form-options">
                <label className="remember-option">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  <span>Remember me</span>
                </label>
              </div>

              {error && (
                <div className="auth-error" role="alert">
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="auth-submit-button"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <div className="auth-divider">
              <span>OR</span>
            </div>

            <p className="auth-switch-text">
              Don't have an account?{" "}
              <Link to="/register">Create an account</Link>
            </p>

            <p className="auth-security-note">
              Your conversations are private and secure.
            </p>

          </div>
        </section>

      </div>
    </div>
  );
}

export default Login;
