import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { FiEye, FiEyeOff } from "react-icons/fi";
const ForgotPassword = () => {
  const [form, setForm] = useState({
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const validateField = (name, value) => {
    let error = "";

    if (name === "email") {
      if (!value.trim()) error = "Email is required";
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        error = "Please enter a valid email address";
    }

    if (name === "password") {
      if (!value) error = "Password is required";
      else if (value.length < 6)
        error = "Password must be at least 6 characters";
    }

    if (name === "confirmPassword") {
      if (!value) error = "Please confirm your password";
      else if (value !== form.password) error = "Passwords do not match";
    }

    setErrors((prev) => ({ ...prev, [name]: error }));
    return error;
  };

  const validateForm = () => {
    const nextErrors = {
      email: validateField("email", form.email),
      password: validateField("password", form.password),
      confirmPassword: validateField("confirmPassword", form.confirmPassword),
    };

    setErrors(nextErrors);
    return !Object.values(nextErrors).some((error) => error);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    validateField(name, value);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/reset-password",
        {
          email: form.email,
          password: form.password,
          confirmPassword: form.confirmPassword,
        },
        {
          headers: {
            "Content-Type": "application/json",
          },
        },
      );

      setMessage(
        response.data?.message ||
          "Your password has been updated successfully. You can now login.",
      );
      setForm({ email: "", password: "", confirmPassword: "" });
      setErrors({});
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.statusText ||
        "Unable to reset password. Please try again.";
      setMessage(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <div className="login-card">
        <h2 className="login-title">Reset Password</h2>
        <p className="login-subtitle">
          Enter the email linked to your account and choose a new password.
        </p>

        {message && (
          <p
            className={`error ${message.includes("successfully") ? "success" : ""}`}
          >
            {message}
          </p>
        )}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="field">
            <label className="label">
              <span>Email Address</span>
              <span className="star">*</span>
            </label>
            <input
              type="email"
              name="email"
              placeholder="name@example.com"
              value={form.email}
              onChange={handleChange}
            />
            {errors.email && <p className="error">{errors.email}</p>}
          </div>

          {/* Password Field */}
          <div className="form-group">
            <label htmlFor="password" className="form-label">
              <span className="form-label-text">Password</span>
              <span className="required-star">*</span>
            </label>

            <div className="password-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="Min. 6 characters with uppercase"
                className={`form-input password-input ${
                  errors.password ? "input-error" : ""
                }`}
              />

              <span
                className={`eye-icon ${showPassword ? "active" : ""}`}
                onClick={() => setShowPassword((s) => !s)}
              >
                {showPassword ? <FiEye /> : <FiEyeOff />}
              </span>
            </div>

            {errors.password && (
              <span className="error-message">{errors.password}</span>
            )}
          </div>

          {/* Confirm Password Field */}
          <div className="form-group">
            <label htmlFor="confirmPassword" className="form-label">
              <span className="form-label-text">Confirm Password</span>
              <span className="required-star">*</span>
            </label>

            <div className="password-wrapper">
              <input
                type={showConfirmPassword ? "text" : "password"}
                id="confirmPassword"
                name="confirmPassword"
                value={form.confirmPassword}
                onChange={handleChange}
                placeholder="Re-enter your password"
                className={`form-input password-input ${
                  errors.confirmPassword ? "input-error" : ""
                }`}
              />

              <span
                className={`eye-icon ${showConfirmPassword ? "active" : ""}`}
                onClick={() => setShowConfirmPassword((s) => !s)}
              >
                {showConfirmPassword ? <FiEye /> : <FiEyeOff />}
              </span>
            </div>

            {errors.confirmPassword && (
              <span className="error-message">{errors.confirmPassword}</span>
            )}

            {form.confirmPassword &&
              !errors.confirmPassword &&
              form.password === form.confirmPassword && (
                <span className="success-message">Passwords match</span>
              )}
          </div>

          <button disabled={loading} className="btn" type="submit">
            {loading ? "Updating password..." : "Reset Password"}
          </button>
        </form>

        <p className="footer">
          Remembered your password? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
};

export default ForgotPassword;
