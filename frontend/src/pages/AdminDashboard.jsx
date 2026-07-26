import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  ArrowLeft,
  RefreshCw,
  Trash2,
  Activity,
  Cpu,
  Database,
  Clock,
  CheckCircle2,
  AlertCircle,
  Zap,
  Server,
  FileText,
  Search,
  Layers,
} from "lucide-react";

const FASTAPI_URL = "http://localhost:8000";

export default function AdminDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [health, setHealth] = useState(null);
  const [performance, setPerformance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isClearing, setIsClearing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [healthRes, perfRes] = await Promise.all([
        fetch(`${FASTAPI_URL}/health`),
        fetch(`${FASTAPI_URL}/performance`),
      ]);

      if (!healthRes.ok) throw new Error(`Health API status: ${healthRes.status}`);
      if (!perfRes.ok) throw new Error(`Performance API status: ${perfRes.status}`);

      const healthData = await healthRes.json();
      const perfData = await perfRes.json();

      setHealth(healthData);
      setPerformance(perfData);
    } catch (err) {
      console.error("Admin dashboard fetch error:", err);
      setError(err.message || "Failed to load performance & health metrics");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleClearLogs = async () => {
    if (!window.confirm("Are you sure you want to clear all performance metric logs?")) {
      return;
    }
    setIsClearing(true);
    try {
      const res = await fetch(`${FASTAPI_URL}/performance`, {
        method: "DELETE",
      });
      if (res.ok) {
        await fetchData();
      } else {
        alert("Failed to clear performance logs.");
      }
    } catch (err) {
      alert(`Error clearing logs: ${err.message}`);
    } finally {
      setIsClearing(false);
    }
  };

  const formatUptime = (seconds) => {
    if (!seconds && seconds !== 0) return "N/A";
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) return `${hrs}h ${mins}m ${secs}s`;
    if (mins > 0) return `${mins}m ${secs}s`;
    return `${secs}s`;
  };

  const filteredMetrics = performance?.metrics?.filter((m) =>
    m.query.toLowerCase().includes(searchTerm.toLowerCase()) ||
    m.route.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  return (
    <div className="admin-container">
      {/* Top Header Navigation */}
      <header className="admin-header">
        <div className="admin-header-left">
          <button onClick={() => navigate("/chat")} className="back-btn" title="Back to Chat">
            <ArrowLeft size={20} />
            <span>Back to Chat</span>
          </button>
          <div className="header-title-group">
            <h1>Admin Dashboard</h1>
            <span className="role-badge">Role: {user?.role || "admin"}</span>
          </div>
        </div>

        <div className="admin-header-actions">
          <button onClick={fetchData} className="admin-action-btn refresh-btn" disabled={loading}>
            <RefreshCw size={18} className={loading ? "spin" : ""} />
            <span>Refresh</span>
          </button>
          <button
            onClick={handleClearLogs}
            className="admin-action-btn clear-btn"
            disabled={isClearing || !performance?.metrics?.length}
          >
            <Trash2 size={18} />
            <span>Clear Logs</span>
          </button>
        </div>
      </header>

      {error && (
        <div className="admin-alert error-alert">
          <AlertCircle size={20} />
          <div>
            <strong>Backend Unreachable:</strong> {error}
            <p>Ensure the Vectorless RAG server is running at <code>http://localhost:8000</code>.</p>
          </div>
        </div>
      )}

      {/* Main Grid Layout */}
      <div className="admin-content">
        {/* System Health Overview */}
        <section className="admin-card">
          <div className="card-header">
            <Server className="icon-primary" size={22} />
            <h2>System Health & Status</h2>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">
                <Activity size={16} />
                <span>API Status</span>
              </div>
              <div className="stat-value">
                <span className={`status-pill ${health?.status === "ok" ? "healthy" : "warning"}`}>
                  {health?.status === "ok" ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                  {health?.status ? health.status.toUpperCase() : "UNKNOWN"}
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">
                <Clock size={16} />
                <span>Uptime</span>
              </div>
              <div className="stat-value text-highlight">
                {formatUptime(health?.uptime_seconds)}
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">
                <Cpu size={16} />
                <span>Version & Mode</span>
              </div>
              <div className="stat-value small-text">
                v{health?.version || "1.0.0"} ({health?.retrieval_mode || "Hybrid"})
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">
                <FileText size={16} />
                <span>Documents Loaded</span>
              </div>
              <div className="stat-value">
                {health?.total_documents ?? health?.documents_loaded ?? 0}
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">
                <Database size={16} />
                <span>Total Index Nodes</span>
              </div>
              <div className="stat-value">
                {health?.total_nodes ?? health?.indexed_nodes ?? 0}
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">
                <Layers size={16} />
                <span>BM25 Status</span>
              </div>
              <div className="stat-value">
                <span className={`status-pill ${health?.bm25_ready ? "healthy" : "neutral"}`}>
                  {health?.bm25_ready ? "READY" : "INACTIVE"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Query Performance Overview */}
        <section className="admin-card">
          <div className="card-header">
            <Zap className="icon-warning" size={22} />
            <h2>Query Performance Overview</h2>
          </div>

          <div className="stats-grid duo">
            <div className="stat-card accent-blue">
              <div className="stat-label">
                <span>Total Queries Executed</span>
              </div>
              <div className="stat-value large">
                {performance?.total_queries ?? 0}
              </div>
            </div>

            <div className="stat-card accent-green">
              <div className="stat-label">
                <span>Avg Response Time</span>
              </div>
              <div className="stat-value large">
                {performance?.avg_response_time_ms ?? 0} <span className="unit">ms</span>
              </div>
            </div>
          </div>
        </section>

        {/* Detailed Performance Metric Log Table */}
        <section className="admin-card full-width">
          <div className="card-header table-header-bar">
            <div className="title-with-icon">
              <Activity className="icon-primary" size={22} />
              <h2>Detailed Query Execution Logs</h2>
            </div>
            <div className="search-box">
              <Search size={16} className="search-icon" />
              <input
                type="text"
                placeholder="Search query or route..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="table-responsive">
            <table className="perf-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Query</th>
                  <th>Route / Intent</th>
                  <th>Classify (ms)</th>
                  <th>Retrieve (ms)</th>
                  <th>Generate (ms)</th>
                  <th>Total Time (ms)</th>
                  <th>Nodes Found</th>
                </tr>
              </thead>
              <tbody>
                {filteredMetrics.length > 0 ? (
                  filteredMetrics.map((metric, idx) => (
                    <tr key={idx}>
                      <td className="timestamp-cell">
                        {metric.timestamp
                          ? new Date(metric.timestamp).toLocaleTimeString()
                          : "-"}
                      </td>
                      <td className="query-cell" title={metric.query}>
                        {metric.query}
                      </td>
                      <td>
                        <span className="route-badge">{metric.route}</span>
                      </td>
                      <td>{metric.t_classify}</td>
                      <td>{metric.t_retrieve}</td>
                      <td>{metric.t_generate}</td>
                      <td className="total-time-cell">
                        <strong>{metric.t_total}</strong>
                      </td>
                      <td>{metric.nodes_found}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="empty-state">
                      {loading
                        ? "Loading metrics..."
                        : performance?.metrics?.length
                        ? "No matching performance logs found."
                        : "No query performance logs available yet. Perform queries in the chat to populate statistics."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
