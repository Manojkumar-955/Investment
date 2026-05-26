// Auth API functions
export const register = async (userData) => {
  const response = await fetch("/api/auth/register", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(userData),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Registration failed");
  }
  return response.json();
};

export const login = async (credentials) => {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Login failed");
  }
  return response.json();
};

// Dashboard API functions
export const fetchDashboard = async (token) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetch("/api/dashboard", {
    headers,
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Dashboard request failed");
  }
  return response.json();
};

export const fetchReferralTree = async (token) => {
  const headers = token ? { Authorization: `Bearer ${token}` } : {};
  const response = await fetch("/api/referrals/tree", {
    headers,
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Referral tree request failed");
  }
  return response.json();
};

export const createInvestment = async (token, investment) => {
  console.log(token, investment);
  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
  const response = await fetch("/api/investments", {
    method: "POST",
    headers,
    body: JSON.stringify(investment),
  });
  console.log(response);
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Create investment failed");
  }
  return response.json();
};

export const createReferral = async (token, referral) => {
  const response = await fetch("/api/referrals", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(referral),
  });
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || "Create referral failed");
  }
  return response.json();
};
