import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import ReferralTree from "./ReferralTree";
import axios from "axios";
import { fetchDashboard, fetchReferralTree, createInvestment } from "../api";
import {
  applyDailyRoiAndLevelIncome,
  flattenReferralTreeWithParent,
} from "../businessLogic";

const PLAN_OPTIONS = [
  {
    id: "basic",
    label: "Basic",
    amount: 250,
    dailyRoiRate: 0.01,
    durationDays: 30,
  },
  {
    id: "silver",
    label: "Silver",
    amount: 600,
    dailyRoiRate: 0.015,
    durationDays: 60,
  },
  {
    id: "gold",
    label: "Gold",
    amount: 1200,
    dailyRoiRate: 0.02,
    durationDays: 90,
  },
];

const FALLBACK_USERS = [
  {
    id: "u1",
    name: "Olivia",
    email: "olivia@example.com",
    balance: 1400,
    referredBy: "u3",
  },
  {
    id: "u2",
    name: "Noah",
    email: "noah@example.com",
    balance: 880,
    referredBy: "u1",
  },
  {
    id: "u3",
    name: "Mia",
    email: "mia@example.com",
    balance: 320,
    referredBy: null,
  },
  {
    id: "u4",
    name: "Ethan",
    email: "ethan@example.com",
    balance: 450,
    referredBy: "u1",
  },
];

const FALLBACK_INVESTMENTS = [
  {
    id: "inv-1",
    userId: "u1",
    plan: "Gold",
    amount: 1200,
    dailyRoiRate: 0.02,
    active: true,
  },
  {
    id: "inv-2",
    userId: "u2",
    plan: "Silver",
    amount: 600,
    dailyRoiRate: 0.015,
    active: true,
  },
  {
    id: "inv-3",
    userId: "u4",
    plan: "Basic",
    amount: 250,
    dailyRoiRate: 0.01,
    active: true,
  },
];

const buildReferralTree = (users) => {
  const nodeMap = new Map(
    users.map((user) => [user.id, { ...user, referrals: [] }]),
  );
  const roots = [];

  nodeMap.forEach((user) => {
    if (user.referredBy && nodeMap.has(user.referredBy)) {
      nodeMap.get(user.referredBy).referrals.push(user);
    } else {
      roots.push(user);
    }
  });

  return roots;
};

const formatDateInput = (date) => new Date(date).toISOString().slice(0, 10);
const calculateEndDate = (startDate, durationDays) => {
  const date = new Date(startDate);
  date.setDate(date.getDate() + durationDays - 1);
  return date.toISOString().slice(0, 10);
};
const formatDateDisplay = (date) => {
  if (!date) return "";
  const parsed = new Date(date);
  return isNaN(parsed.getTime()) ? String(date) : parsed.toLocaleDateString();
};

const HomePage = () => {
  const [users, setUsers] = useState([]);
  const [investments, setInvestments] = useState([]);
  const [referralNodes, setReferralNodes] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState("basic");
  const [selectedStartDate, setSelectedStartDate] = useState(
    formatDateInput(new Date()),
  );
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [currentUser, setCurrentUser] = useState(null);
  const [referralIncome, setReferralIncome] = useState(null);
  const navigate = useNavigate();

  const normalizeUser = (user) => {
    if (!user) {
      return null;
    }

    return {
      id: user.id || user._id || "",
      name: user.name || user.fullName || user.username || "Unknown",
      email: user.email || "",
      balance: Number(user.balance) || 0,
      referredBy:
        user.referredBy ||
        user.sponsor_id ||
        user.sponsorId ||
        user.referred_by ||
        null,
      referralCode: user.referralCode || user.referral_code || "",
    };
  };
  const normalizeReferralNode = (node) => ({
    id: node.id || node._id || "",
    name: node.name || "",
    email: node.email || "",
    referralCode: node.referralCode || "",
    referredBy: node.referredBy ?? null, // ✅ REQUIRED
    referrals: Array.isArray(node.referrals)
      ? node.referrals.map(normalizeReferralNode)
      : [],
  });

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    setToken("");
    setCurrentUser(null);
    setUsers([]);
    setInvestments([]);
    setReferralNodes([]);
    navigate("/login");
  };

  const selectedEndDate = useMemo(() => {
    const plan =
      PLAN_OPTIONS.find((option) => option.id === selectedPlanId) ||
      PLAN_OPTIONS[0];
    return calculateEndDate(selectedStartDate, plan.durationDays);
  }, [selectedPlanId, selectedStartDate]);

  const dashboardResults = useMemo(() => {
    if (!referralNodes || referralNodes.length === 0) {
      console.log("⏳ Referral tree not loaded yet, skipping calculation");
      return {
        users,
        dailyRoiPayouts: [],
        levelIncomePayouts: [],
        summary: {
          totalDailyRoi: 0,
          totalLevelIncome: 0,
          totalPayout: 0,
        },
      };
    }

    const flattenedTreeUsers = flattenReferralTreeWithParent(referralNodes);

    const userMap = new Map();

    // 1️⃣ Add dashboard users
    users.forEach((u) => {
      userMap.set(String(u.id), {
        ...u,
        id: String(u.id),
        referredBy: u.referredBy ? String(u.referredBy) : null,
      });
    });

    // 2️⃣ Add referral tree users (parents INCLUDED)
    flattenedTreeUsers.forEach((treeUser) => {
      const existing = userMap.get(treeUser.id) || {};
      userMap.set(treeUser.id, {
        ...existing,
        ...treeUser,
        id: String(treeUser.id),
        referredBy: treeUser.referredBy ? String(treeUser.referredBy) : null,
      });
    });

    const mergedUsers = Array.from(userMap.values());

    return applyDailyRoiAndLevelIncome(mergedUsers, investments);
  }, [users, investments, referralNodes]);
  const totalInvested = investments
    .filter((investment) => investment.active)
    .reduce((sum, investment) => sum + investment.amount, 0);

  const totalInvestmentCount = investments.filter(
    (investment) => investment.active,
  ).length;

  const loadDashboard = async () => {
    setLoading(true);
    setError("");
    const token = localStorage.getItem("token");
    setToken(token || "");
    const storedUserRaw = localStorage.getItem("user");
    const storedUser = normalizeUser(
      storedUserRaw ? JSON.parse(storedUserRaw) : null,
    );
    const user_id = storedUser?.id;

    try {
      const [dashboardData, referralData] = await Promise.all([
        fetchDashboard(token, user_id),
        fetchReferralTree(token),
      ]);
      console.log("referralData", referralData);

      const apiCurrentUser =
        normalizeUser(dashboardData?.user) || storedUser || null;
      const apiUsers = Array.isArray(dashboardData?.users)
        ? dashboardData.users.map(normalizeUser)
        : apiCurrentUser
          ? [apiCurrentUser]
          : [];
      const apiInvestments = Array.isArray(dashboardData?.investments)
        ? dashboardData.investments.map((inv) => {
            const planConfig = PLAN_OPTIONS.find(
              (option) =>
                option.id === inv.plan ||
                option.label.toLowerCase() === String(inv.plan).toLowerCase(),
            );

            const startDate =
              inv.startDate || inv.createdAt || new Date().toISOString();

            const endDate =
              inv.endDate ||
              (planConfig
                ? calculateEndDate(startDate, planConfig.durationDays)
                : new Date().toISOString());

            return {
              id: inv._id,
              userId: String(inv.user), // ✅ FIX
              plan: inv.plan,
              amount: Number(inv.amount) || 0,
              dailyRoiRate:
                typeof inv.dailyRoiPercent === "number"
                  ? inv.dailyRoiPercent / 100
                  : 0,
              active: inv.status === "active",
              status: inv.status,
              startDate,
              endDate,
              createdAt: inv.createdAt,
            };
          })
        : FALLBACK_INVESTMENTS;
      // API returns { tree: [...] } or an array; handle both shapes and normalize
      const apiReferralNodes = Array.isArray(referralData?.tree)
        ? referralData.tree.map(normalizeReferralNode)
        : Array.isArray(referralData)
          ? referralData.map(normalizeReferralNode)
          : [];
      setReferralNodes(apiReferralNodes);
      setUsers(apiUsers);
      setCurrentUser(apiCurrentUser);
      setInvestments(apiInvestments);
    } catch (fetchError) {
      setUsers(storedUser ? [storedUser] : []);
      setCurrentUser(storedUser);
      setInvestments(FALLBACK_INVESTMENTS);
      setReferralNodes([]);
      setError("Unable to load API data. Showing stored user info only.");
    } finally {
      setLoading(false);
    }
  };
  const getIncome = async () => {
    try {
      const res = await axios.get("/api/referrals/income", {
        headers: { Authorization: `Bearer ${token}` },
      });

      const levelIncome = Number(res.data.income.total || 0);

      // ROI from dashboard calculation
      const roiIncome = Number(dashboardResults?.summary?.totalDailyRoi || 0);

      const totalIncome = levelIncome + roiIncome;

      setReferralIncome(levelIncome);

      setCurrentUser((prev) => ({
        ...prev,
        balance: Number(prev?.balance || 0) + totalIncome,
      }));
    } catch (err) {
      console.error("Income fetch failed", err);
    }
  };
  useEffect(() => {
    getIncome();

    loadDashboard();
  }, []);

  const handleCreateInvestment = async (event) => {
    event.preventDefault();
    if (!currentUser) {
      setError("No current user is available for investment creation.");
      return;
    }

    setSubmitting(true);
    setError("");

    const authToken = token || localStorage.getItem("token");
    if (!authToken) {
      setError("You must be logged in to create an investment.");
      setSubmitting(false);
      return;
    }

    const plan =
      PLAN_OPTIONS.find((option) => option.id === selectedPlanId) ||
      PLAN_OPTIONS[0];
    const newInvestment = {
      id: `inv-${Date.now()}`,
      userId: currentUser.id,
      plan: plan.label,
      amount: plan.amount,
      dailyRoiRate: plan.dailyRoiRate,
      startDate: selectedStartDate,
      endDate: selectedEndDate,
      status: "active",
      active: true,
      createdAt: new Date().toISOString(),
    };
    const apiInvestment = {
      amount: plan.amount,
      plan: plan.id,
      startDate: selectedStartDate,
    };
    console.log("newInvestment:", newInvestment);
    console.log("apiInvestment payload:", apiInvestment);

    try {
      await createInvestment(authToken, apiInvestment);
    } catch (apiError) {
      console.error("Create investment failed:", apiError);
      setError(apiError.message || "Unable to create investment.");
    }

    setInvestments((prev) => [...prev, newInvestment]);
    setSubmitting(false);
  };

  return (
    <div
      className="homepage-dashboard"
      style={{ padding: 20, fontFamily: "Arial, sans-serif" }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 16,
          flexWrap: "wrap",
          marginBottom: 20,
          padding: 16,
          borderRadius: 8,
          background: "#fff",
          border: "1px solid #ddd",
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 700 }}>
          {currentUser ? `Hello, ${currentUser.name}` : "Hello, Guest"}
        </div>

        <div style={{ flex: "1 1 320px", textAlign: "center" }}>
          <h1 style={{ margin: 0 }}>Investment Dashboard</h1>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 16,
            flexWrap: "wrap",
            justifyContent: "flex-end",
          }}
        >
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: 14, color: "#555", marginBottom: 4 }}>
              Balance
            </div>
            <div style={{ fontSize: 24, fontWeight: 700 }}>
              ${Number(currentUser?.balance || 0).toFixed(2)}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            style={{
              padding: "10px 18px",
              borderRadius: 6,
              border: "none",
              background: "#d32f2f",
              color: "white",
              cursor: "pointer",
              height: 48,
            }}
          >
            Logout
          </button>
        </div>
      </header>

      {loading ? (
        <p>Loading dashboard...</p>
      ) : (
        <>
          {error && (
            <div style={{ marginBottom: 16, color: "#b71c1c" }}>{error}</div>
          )}

          <div
            style={{
              display: "grid",
              gap: 16,
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            }}
          >
            <section
              style={{
                padding: 16,
                border: "1px solid #ddd",
                borderRadius: 8,
                background: "#fff",
              }}
            >
              <h2>Total Investments</h2>
              <p style={{ fontSize: 28, margin: 8, fontWeight: 700 }}>
                ${totalInvested.toFixed(2)}
              </p>
              <p>{totalInvestmentCount} active investment(s)</p>
            </section>

            <section
              style={{
                padding: 16,
                border: "1px solid #ddd",
                borderRadius: 8,
                background: "#fff",
              }}
            >
              <h2>Daily ROI</h2>
              <p style={{ fontSize: 28, margin: 8, fontWeight: 700 }}>
                ${dashboardResults.summary.totalDailyRoi.toFixed(2)}
              </p>
              <p>Calculated for all active plans</p>
            </section>

            <section
              style={{
                padding: 16,
                border: "1px solid #ddd",
                borderRadius: 8,
                background: "#fff",
              }}
            >
              <h2>Level Income</h2>
              <p style={{ fontSize: 28, margin: 8, fontWeight: 700 }}>
                ${Number(referralIncome || 0).toFixed(2)}
              </p>
              <p>Referral hierarchy payouts</p>
            </section>
          </div>

          <section
            style={{
              marginTop: 24,
              display: "grid",
              gap: 24,
              gridTemplateColumns: "2fr 1fr",
            }}
          >
            <div>
              <div
                style={{
                  marginBottom: 16,
                  padding: 16,
                  border: "1px solid #ddd",
                  borderRadius: 8,
                  background: "#fff",
                }}
              >
                <h2>Referrals</h2>
                <ReferralTree nodes={referralNodes} />
              </div>

              <div
                style={{
                  marginTop: 24,
                  padding: 16,
                  border: "1px solid #ddd",
                  borderRadius: 8,
                  background: "#fff",
                }}
              >
                <h2>Investment Breakdown</h2>
                <table style={{ width: "100%", borderCollapse: "collapse" }}>
                  <thead>
                    <tr>
                      <th
                        style={{
                          textAlign: "left",
                          borderBottom: "1px solid #ddd",
                          padding: "8px",
                        }}
                      >
                        Plan
                      </th>
                      <th
                        style={{
                          textAlign: "right",
                          borderBottom: "1px solid #ddd",
                          padding: "8px",
                        }}
                      >
                        Amount
                      </th>
                      <th
                        style={{
                          textAlign: "right",
                          borderBottom: "1px solid #ddd",
                          padding: "8px",
                        }}
                      >
                        Start Date
                      </th>
                      <th
                        style={{
                          textAlign: "right",
                          borderBottom: "1px solid #ddd",
                          padding: "8px",
                        }}
                      >
                        End Date
                      </th>
                      <th
                        style={{
                          textAlign: "center",
                          borderBottom: "1px solid #ddd",
                          padding: "8px",
                        }}
                      >
                        Status
                      </th>
                      <th
                        style={{
                          textAlign: "right",
                          borderBottom: "1px solid #ddd",
                          padding: "8px",
                        }}
                      >
                        Daily ROI
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {investments.map((investment) => (
                      <tr key={investment.id}>
                        <td style={{ padding: "8px 8px 8px 0" }}>
                          {investment.plan}
                        </td>
                        <td style={{ padding: "8px", textAlign: "right" }}>
                          ${investment.amount.toFixed(2)}
                        </td>
                        <td style={{ padding: "8px", textAlign: "right" }}>
                          {formatDateDisplay(investment.startDate)}
                        </td>
                        <td style={{ padding: "8px", textAlign: "right" }}>
                          {formatDateDisplay(investment.endDate)}
                        </td>
                        <td
                          style={{
                            padding: "8px",
                            textAlign: "center",
                            textTransform: "capitalize",
                          }}
                        >
                          {investment.status || "active"}
                        </td>
                        <td style={{ padding: "8px", textAlign: "right" }}>
                          $
                          {(
                            investment.amount * investment.dailyRoiRate
                          ).toFixed(2)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <aside
              style={{
                padding: 16,
                border: "1px solid #ddd",
                borderRadius: 8,
                background: "#fff",
              }}
            >
              <h2>Create Investment</h2>
              <form onSubmit={handleCreateInvestment}>
                <label style={{ display: "block", marginBottom: 12 }}>
                  Choose Plan
                  <select
                    value={selectedPlanId}
                    onChange={(event) => setSelectedPlanId(event.target.value)}
                    style={{
                      width: "100%",
                      marginTop: 8,
                      padding: 10,
                      borderRadius: 6,
                      border: "1px solid #ccc",
                    }}
                  >
                    {PLAN_OPTIONS.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.label} — ${plan.amount} @{" "}
                        {(plan.dailyRoiRate * 100).toFixed(2)}% daily
                      </option>
                    ))}
                  </select>
                </label>

                <label style={{ display: "block", marginBottom: 12 }}>
                  Start Date
                  <input
                    type="date"
                    value={selectedStartDate}
                    onChange={(event) =>
                      setSelectedStartDate(event.target.value)
                    }
                    style={{
                      width: "100%",
                      marginTop: 8,
                      padding: 10,
                      borderRadius: 6,
                      border: "1px solid #ccc",
                    }}
                  />
                </label>

                <div
                  style={{
                    marginBottom: 16,
                    padding: 12,
                    borderRadius: 6,
                    background: "#f5f5f5",
                    border: "1px solid #ddd",
                  }}
                >
                  <strong>End Date:</strong>{" "}
                  {formatDateDisplay(selectedEndDate)}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  style={{
                    width: "100%",
                    padding: 12,
                    borderRadius: 6,
                    border: "none",
                    background: "#1976d2",
                    color: "white",
                    cursor: "pointer",
                  }}
                >
                  {submitting ? "Creating investment..." : "Create investment"}
                </button>
              </form>

              {currentUser && (
                <div style={{ marginTop: 20 }}>
                  {currentUser.referralCode && (
                    <div
                      style={{
                        marginTop: 16,
                        padding: 12,
                        borderRadius: 8,
                        background: "#f5f5f5",
                        border: "1px solid #ddd",
                      }}
                    >
                      <p style={{ margin: 0, fontWeight: 700 }}>
                        Your referral code
                      </p>
                      <p style={{ margin: "8px 0 0", fontSize: 16 }}>
                        {currentUser.referralCode}
                      </p>
                      <small>
                        Share this code with friends to earn referral income.
                      </small>
                    </div>
                  )}
                </div>
              )}
            </aside>
          </section>
        </>
      )}
    </div>
  );
};

export default HomePage;
