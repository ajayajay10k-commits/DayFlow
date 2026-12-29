import { useState } from "react";
import { Bot, Send, Sparkles } from "lucide-react";
import Header from "../components/Header";
import MarkdownResponse from "../components/MarkdownResponse";
import { API_REQUEST_TIMEOUT, apiRequest } from "../services/api";
import { useApp } from "../context/AppContext";

const suggestions = [
  { title: "Plan my morning", text: "Create a focused 20-minute morning routine." },
  { title: "Build consistency", text: "Suggest a gentle habit for the next 7 days." },
  { title: "Review progress", text: "Give me practical feedback on my current habits." },
];

export default function Assistant() {
  const { habits, remoteMode } = useApp();
  const [messages, setMessages] = useState([
    { role: "assistant", text: "Hi! I'm your DayFlow habit coach. Tell me what you'd like to improve." },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const send = async (text = input) => {
    const prompt = text.trim();
    if (!prompt || loading) return;
    setInput("");
    setError("");
    setMessages((current) => [...current, { role: "user", text: prompt }]);
    setLoading(true);
    try {
      if (!remoteMode) {
        setMessages((current) => [...current, {
          role: "assistant",
          text: "Connect the DayFlow API to use the Gemini-powered coach. Your local habits remain available.",
        }]);
        return;
      }
      const data = await apiRequest("/ai/chat", {
        method: "POST",
        timeout: API_REQUEST_TIMEOUT + 15000,
        body: JSON.stringify({
          prompt,
          habits: habits.map(({ name, category, schedule, completions }) => ({
            name,
            category,
            schedule,
            completed: Object.values(completions || {}).filter(Boolean).length,
          })),
        }),
      });
      setMessages((current) => [...current, { role: "assistant", text: data.reply }]);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="main-content">
      <Header title="AI Assistant" />
      <div className="dashboard-content">
        <section className="page-heading">
          <div>
            <p className="date-label">PERSONAL COACH</p>
            <h1>AI Assistant</h1>
            <p>Plan routines, understand progress, and stay motivated.</p>
          </div>
        </section>
        {error && <div className="form-error" role="alert">{error}</div>}
        <div className="assistant-layout">
          <section className="assistant-card">
            <div className="assistant-header">
              <div className="assistant-avatar"><Bot size={22} /></div>
              <div><h2>DayFlow Coach</h2><p>Personalized habit guidance</p></div>
            </div>
            <div className="assistant-messages">
              {messages.map((message, index) => (
                <div className={`assistant-message ${message.role}`} key={`${message.role}-${index}`}>
                  {message.role === "assistant"
                    ? <MarkdownResponse text={message.text} />
                    : message.text}
                </div>
              ))}
              {loading && <div className="assistant-message">Thinking...</div>}
            </div>
            <form className="assistant-input" onSubmit={(event) => { event.preventDefault(); void send(); }}>
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder="Ask about your habits..."
                aria-label="Message DayFlow Coach"
              />
              <button type="submit" aria-label="Send message"><Send size={18} /></button>
            </form>
          </section>
          <aside className="suggestion-panel">
            <div className="suggestion-card premium-card">
              <Sparkles size={20} />
              <h3>DayFlow Premium</h3>
              <p>Advanced coaching and insights.</p>
              <span className="premium-badge">COMING SOON</span>
            </div>
            {suggestions.map((suggestion) => (
              <button
                type="button"
                className="suggestion-card"
                key={suggestion.title}
                onClick={() => void send(suggestion.text)}
              >
                <strong>{suggestion.title}</strong>
                <span>{suggestion.text}</span>
              </button>
            ))}
          </aside>
        </div>
      </div>
    </main>
  );
}
