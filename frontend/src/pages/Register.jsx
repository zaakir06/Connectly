
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Eye,
  EyeOff,
  MessageCircle,
  Lock,
  Mail,
  User,
  AtSign,
} from "lucide-react";

import { apiRequest, saveToken } from "../services/api";
import "./Login.css";

function Register() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");

    const {
      name,
      username,
      email,
      password,
      confirmPassword,
    } = formData;

    if (
      !name.trim() ||
      !username.trim() ||
      !email.trim() ||
      !password ||
      !confirmPassword
    ) {
      setError("Please fill in all fields.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          name: name.trim(),
          username: username.trim(),
          email: email.trim(),
          password,
        }),
      });

      saveToken(data.token);
      navigate("/all-chats");
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page register-page">
      <div className="auth-container">

        {/* LEFT VISUAL SECTION */}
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
                <div className="illustration-avatar">C</div>

                <div className="illustration-lines">
                  <span></span>
                  <span></span>
                </div>

                <div className="illustration-dot"></div>
              </div>

              <div className="illustration-message message-one">
                Welcome to Connectly!
              </div>

              <div className="illustration-message message-two">
                Let's start chatting 😊
              </div>

              <div className="illustration-main-icon">
                <MessageCircle size={48} />
              </div>
            </div>

            <h1>Your conversations start here.</h1>

            <p>
              Create your account and connect with friends,
              build groups, and enjoy conversations in real time.
            </p>
          </div>

          <div className="auth-visual-footer">
            © 2026 Connectly. All rights reserved.
          </div>
        </section>

        {/* RIGHT REGISTER FORM */}
        <section className="auth-form-section">
          <div className="auth-form-wrapper">

            <div className="auth-mobile-brand">
              <MessageCircle size={25} />
              <span>Connectly</span>
            </div>

            <div className="auth-heading">
              <span className="auth-eyebrow">GET STARTED</span>
              <h2>Create your account</h2>
              <p>Fill in your details to join Connectly.</p>
            </div>

            <form className="auth-form" onSubmit={handleRegister}>

              {/* FULL NAME */}
              <div className="auth-field">
                <label htmlFor="register-name">Full name</label>

                <div className="auth-input-wrapper">
                  <User size={18} />

                  <input
                    id="register-name"
                    type="text"
                    name="name"
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={handleChange}
                    autoComplete="name"
                    required
                  />
                </div>
              </div>

              {/* USERNAME */}
              <div className="auth-field">
                <label htmlFor="register-username">Username</label>

                <div className="auth-input-wrapper">
                  <AtSign size={18} />

                  <input
                    id="register-username"
                    type="text"
                    name="username"
                    placeholder="Choose a username"
                    value={formData.username}
                    onChange={handleChange}
                    autoComplete="username"
                    required
                  />
                </div>
              </div>

              {/* EMAIL */}
              <div className="auth-field">
                <label htmlFor="register-email">Email address</label>

                <div className="auth-input-wrapper">
                  <Mail size={18} />

                  <input
                    id="register-email"
                    type="email"
                    name="email"
                    placeholder="you@example.com"
                    value={formData.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div className="auth-field">
                <label htmlFor="register-password">Password</label>

                <div className="auth-input-wrapper">
                  <Lock size={18} />

                  <input
                    id="register-password"
                    type={showPassword ? "text" : "password"}
                    name="password"
                    placeholder="Create a password"
                    value={formData.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              {/* CONFIRM PASSWORD */}
              <div className="auth-field">
                <label htmlFor="register-confirm-password">
                  Confirm password
                </label>

                <div className="auth-input-wrapper">
                  <Lock size={18} />

                  <input
                    id="register-confirm-password"
                    type={showConfirmPassword ? "text" : "password"}
                    name="confirmPassword"
                    placeholder="Re-enter your password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />

                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={18} />
                    ) : (
                      <Eye size={18} />
                    )}
                  </button>
                </div>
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
                {loading ? "Creating account..." : "Create account"}
              </button>

            </form>

            <div className="auth-divider">
              <span>OR</span>
            </div>

            <p className="auth-switch-text">
              Already have an account?{" "}
              <Link to="/login">Sign in</Link>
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

export default Register;
