import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  Send,
  Menu,
  LogOut,
  User,
  Sparkles,
  MessageSquare,
  Shield,
} from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function Chat() {
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hello! I'm Iqra Assist. How can I help you today?",
      isBot: true,
    },
  ]);
  const [input, setInput] = useState("");
  const [isSidebarOpen, setSidebarOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    const userQuery = input.trim();
    setInput("");
    setIsLoading(true);

    // Add user message to UI
    const userMessageId = Date.now();
    setMessages((prev) => [
      ...prev,
      { id: userMessageId, text: userQuery, isBot: false },
    ]);

    // Add a placeholder bot message for loading
    const botMessageId = Date.now() + 1;
    setMessages((prev) => [
      ...prev,
      { id: botMessageId, text: "Thinking...", isBot: true, isLoading: true },
    ]);

    try {
      // console.log(user)
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:3000/api/chat/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ query: userQuery, user }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to get response");
      }

      // Replace placeholder with real answer
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === botMessageId
            ? {
                ...msg,
                text: data.answer || "Sorry, I couldn't get a proper response.",
                isLoading: false,
              }
            : msg,
        ),
      );
    } catch (error) {
      console.error("Chat API error:", error);
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === botMessageId
            ? {
                ...msg,
                text: `Error: ${error.message || "Could not connect to service"}`,
                isError: true,
                isLoading: false,
              }
            : msg,
        ),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="chat-layout">
      {/* Sidebar */}
      <aside className={`sidebar ${isSidebarOpen ? "open" : "closed"}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <Sparkles className="text-primary" />
            <span>Iqra Assist</span>
          </div>
        </div>

        <div className="sidebar-content">
          <button
            className="new-chat-btn"
            onClick={() =>
              setMessages([
                {
                  id: 1,
                  text: "Hello! I'm Iqra Assist. How can I help you today?",
                  isBot: true,
                },
              ])
            }
          >
            <MessageSquare size={18} />
            <span>New Chat</span>
          </button>

          <div className="history-section">
            <p className="section-title">Today</p>
            <div className="history-item active">Prototype Discussion</div>
            <div className="history-item">Model Integration</div>
          </div>

          {user?.role === "admin" && (
            <div className="admin-nav-section">
              <button
                className="admin-link-btn"
                onClick={() => navigate("/admin")}
              >
                <Shield size={18} />
                <span>Admin Dashboard</span>
              </button>
            </div>
          )}
        </div>

        <div className="sidebar-footer">
          <div className="user-profile">
            <div className="avatar">
              <User size={20} />
            </div>
            <div className="user-info">
              <span className="user-name">{user?.name || "User"}</span>
              {user?.role && <span className="user-role-tag">{user.role}</span>}
            </div>
          </div>
          <button onClick={handleLogout} className="logout-btn" title="Logout">
            <LogOut size={20} />
          </button>
        </div>
      </aside>

      {/* Main Chat Area */}
      <main className="chat-main">
        <header className="chat-header">
          <button
            className="toggle-sidebar"
            onClick={() => setSidebarOpen(!isSidebarOpen)}
          >
            <Menu size={24} />
          </button>
          <div className="model-selector">
            <span>Iqra Model (v1.0)</span>
          </div>
          <div className="spacer"></div>
        </header>

        <div className="messages-container">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`message-wrapper ${msg.isBot ? "bot" : "user"}`}
            >
              <div className="message-content">
                <div className="message-avatar">
                  {msg.isBot ? <Sparkles size={20} /> : <User size={20} />}
                </div>
                <div
                  className={`message-text ${msg.isLoading ? "loading-pulse" : ""} ${msg.isError ? "error-text" : ""}`}
                >
                  {msg.isBot ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.text}
                    </ReactMarkdown>
                  ) : (
                    msg.text
                  )}
                </div>
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>

        <div className="input-area">
          <form onSubmit={handleSend} className="input-form">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Message Iqra Assist..."
              className="chat-input"
              disabled={isLoading}
            />
            <button
              type="submit"
              className={`send-button ${input.trim() && !isLoading ? "active" : ""}`}
              disabled={!input.trim() || isLoading}
            >
              <Send size={20} />
            </button>
          </form>
          <p className="disclaimer">
            Iqra Assist can make mistakes. Consider verifying important
            information.
          </p>
        </div>
      </main>
    </div>
  );
}
