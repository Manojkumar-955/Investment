import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/SplashScreen.css";

const SplashScreen = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      navigate("/login");
    }, 5000); // Redirect to login after 5 seconds

    return () => clearTimeout(timer);
  }, [navigate]);

  return (
    <div className="splash-container">
      <div className="splash-content">
        {/* Animated Background Elements */}
        <div className="animated-bg">
          <div className="circle circle-1"></div>
          <div className="circle circle-2"></div>
          <div className="circle circle-3"></div>
        </div>

        {/* Logo/Icon Section */}
        <div className="splash-icon">
          <div className="icon-wrapper">
            <svg
              className="investment-icon"
              viewBox="0 0 100 100"
              xmlns="http://www.w3.org/2000/svg"
            >
              {/* Chart bars */}
              <rect
                x="15"
                y="70"
                width="12"
                height="20"
                className="bar bar-1"
              />
              <rect
                x="35"
                y="55"
                width="12"
                height="35"
                className="bar bar-2"
              />
              <rect
                x="55"
                y="40"
                width="12"
                height="50"
                className="bar bar-3"
              />
              <rect
                x="75"
                y="25"
                width="12"
                height="65"
                className="bar bar-4"
              />

              {/* Trend line */}
              <polyline
                points="15,75 35,60 55,45 75,30"
                className="trend-line"
              />

              {/* Circle */}
              <circle cx="50" cy="50" r="45" className="circle-outline" />
            </svg>
          </div>
        </div>

        {/* Text Section */}
        <div className="splash-text">
          <h1 className="splash-title">
            <span className="word">Invest</span>
            <span className="word">Smart</span>
            <span className="word">Grow</span>
          </h1>
          <p className="splash-subtitle">
            Welcome to Your Investment Dashboard
          </p>
          <p className="splash-description">
            Smart investing, better returns, brighter future
          </p>
        </div>

        {/* Loading Indicator */}
        <div className="loading-section">
          <div className="loader">
            <div className="dot dot-1"></div>
            <div className="dot dot-2"></div>
            <div className="dot dot-3"></div>
          </div>
          <p className="loading-text">Preparing your dashboard...</p>
        </div>

        {/* Progress Bar */}
        <div className="progress-container">
          <div className="progress-bar"></div>
        </div>
      </div>
    </div>
  );
};

export default SplashScreen;
