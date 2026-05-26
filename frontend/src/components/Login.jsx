import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiEye, FiEyeOff } from "react-icons/fi";

const Login = () => {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    email: "",
    password: "",
    remember: false,
  });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const validateField = (name, value) => {
    const nextErrors = { ...errors };

    if (name === "email") {
      if (!value) nextErrors.email = "Email is required";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        nextErrors.email = "Invalid email address";
      else delete nextErrors.email;
    }

    if (name === "password") {
      if (!value) nextErrors.password = "Password is required";
      else if (value.length < 6) nextErrors.password = "Minimum 6 characters";
      else delete nextErrors.password;
    }

    setErrors(nextErrors);
  };

  const validate = () => {
    const err = {};

    if (!form.email) err.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      err.email = "Invalid email address";

    if (!form.password) err.password = "Password is required";
    else if (form.password.length < 6) err.password = "Minimum 6 characters";

    setErrors(err);
    return Object.keys(err).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setErrors((prev) => ({ ...prev, general: undefined }));

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/login",
        {
          email: form.email,
          password: form.password,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      if (response.status === 200) {
        const token = response.data?.token;
        const user = response.data?.user;
        if (token) {
          localStorage.setItem("token", token);
        }
        if (user) {
          localStorage.setItem("user", JSON.stringify(user));
        }
        navigate("/home");
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.statusText ||
        "Login failed. Please check your credentials.";
      setErrors((prev) => ({ ...prev, general: message }));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <h2 className="login-title">Welcome </h2>
        <p className="login-subtitle">Login to your account</p>

        <form onSubmit={submit} className="login-form">
          {/* Email */}
          {errors.general && (
            <p className="error general-error">{errors.general}</p>
          )}

          <div className="field">
            <label className="label">
              <span>Email Address</span>
              <span className="star">*</span>
            </label>
            <input
              type="email"
              placeholder="name@example.com"
              value={form.email}
              onChange={(e) => {
                const email = e.target.value;
                setForm((prev) => ({ ...prev, email }));
                validateField("email", email);
              }}
            />
            {errors.email && <p className="error">{errors.email}</p>}
          </div>

          {/* Password */}
          <div className="field">
            <label className="label">
              <span>Password</span>
              <span className="star">*</span>
            </label>

            <div className="password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={form.password}
                onChange={(e) => {
                  const password = e.target.value;
                  setForm((prev) => ({ ...prev, password }));
                  validateField("password", password);
                }}
                className="password-input"
              />

              <span
                className="eye-icon"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <FiEye /> : <FiEyeOff />}
              </span>
            </div>

            {errors.password && <p className="error">{errors.password}</p>}
          </div>

          {/* Remember + Forgot */}
          <div className="row">
            <Link to="/forgot-password" className="forgot">
              Forgot password?
            </Link>
          </div>

          <button disabled={loading} className="btn">
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="footer">
          Don’t have an account? <Link to="/register">Sign up</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
