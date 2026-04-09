"use client";

import { useState } from "react";
import { Brain, Sparkles, Send, MessageSquare, LayoutList } from "lucide-react";
import MarkdownRenderer from "./MarkdownRenderer";
import { TeamData } from "@/types/team";
import { toast } from "sonner";

type UIState = "idle" | "loading" | "success";

type Props = {
  state: UIState;
  recommendation: string;
  teamData: TeamData;
};

export default function AnalysisPanel({ state, recommendation, teamData }: Props) {
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<{ role: string; content: string }[]>([]);
  const [isChatLoading, setIsChatLoading] = useState(false);

  const handleSendChat = async () => {
    if (!chatInput.trim() || isChatLoading) return;

    const userMessage = chatInput.trim();
    setChatInput("");
    setChatHistory((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          teamData,
          chatHistory: chatHistory,
          prompt: userMessage,
        }),
      });
      const data = await res.json();
      
      setChatHistory((prev) => [
        ...prev,
        { role: "assistant", content: data.reply || "Помилка відповіді." },
      ]);
    } catch (e) {
      setChatHistory((prev) => [
        ...prev,
        { role: "assistant", content: "⚠️ Помилка з'єднання з AI Copilot." },
      ]);
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleSlackExport = () => {
    toast.success("Звіт успішно відправлено в канал #management", {
      description: "Команда отримає сповіщення найближчим часом.",
      icon: <MessageSquare size={16} />
    });
  };

  const handleJiraExport = () => {
    toast.success("Задачі успішно оновлено в Jira!", {
      description: "Зміни виконавців синхронізовано.",
      icon: <LayoutList size={16} />
    });
  };

  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Panel header */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          marginBottom: 10,
          paddingBottom: 16,
          borderBottom: "1px solid var(--border)",
        }}
      >
        <div
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            background: "linear-gradient(135deg, rgba(139,92,246,0.3), rgba(99,102,241,0.3))",
            border: "1px solid rgba(139,92,246,0.3)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Brain size={18} color="#a78bfa" />
        </div>
        <div>
          <p style={{ fontWeight: 600, fontSize: 15, color: "var(--text-primary)" }}>
            AI Аналіз
          </p>
          <p style={{ fontSize: 12, color: "var(--text-muted)" }}>Gemini 3.0 Flash</p>
        </div>
        
        {/* Export Buttons */}
        <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
          <button onClick={handleJiraExport} title="Синхронізувати з Jira" style={{ padding: "6px 10px", borderRadius: 8, background: "rgba(37,99,235,0.1)", color: "#3b82f6", border: "1px solid rgba(37,99,235,0.2)", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
            <LayoutList size={14} /> Jira
          </button>
          <button onClick={handleSlackExport} title="Відправити у Slack" style={{ padding: "6px 10px", borderRadius: 8, background: "rgba(16,185,129,0.1)", color: "#10b981", border: "1px solid rgba(16,185,129,0.2)", fontSize: 12, fontWeight: 600, display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
            <MessageSquare size={14} /> Slack
          </button>
        </div>
      </div>

      {/* Content area */}
      <div style={{ flex: 1, overflowY: "auto", paddingRight: 4, display: "flex", flexDirection: "column" }}>
        {/* IDLE */}
        {state === "idle" && (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              textAlign: "center",
              padding: "40px 20px",
              gap: 16,
            }}
          >
            <div
              style={{
                width: 80,
                height: 80,
                borderRadius: "50%",
                background: "linear-gradient(135deg, rgba(139,92,246,0.15), rgba(99,102,241,0.15))",
                border: "1px solid rgba(139,92,246,0.2)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                position: "relative",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: -8,
                  borderRadius: "50%",
                  border: "1px dashed rgba(139,92,246,0.2)",
                  animation: "spin 12s linear infinite",
                }}
              />
              <Sparkles size={32} color="#8b5cf6" />
            </div>
            <div>
              <p style={{ fontSize: 18, fontWeight: 600, color: "var(--text-primary)", marginBottom: 8 }}>
                Готовий до аналізу
              </p>
              <p style={{ fontSize: 14, color: "var(--text-muted)", lineHeight: 1.6, maxWidth: 260 }}>
                Натисніть кнопку <strong style={{ color: "var(--text-secondary)" }}>«Проаналізувати»</strong>, щоб AI оцінив навантаження
              </p>
            </div>
          </div>
        )}

        {/* LOADING */}
        {state === "loading" && (
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 20,
              padding: "40px 20px",
            }}
          >
            <div className="spinner" />
            <div style={{ textAlign: "center" }}>
              <p style={{ fontSize: 15, fontWeight: 600, color: "var(--text-primary)", marginBottom: 8 }}>
                AI аналізує команду...
              </p>
            </div>
          </div>
        )}

        {/* SUCCESS (Main Report + Chat) */}
        {state === "success" && (
          <div className="fade-in-up" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div>
               <MarkdownRenderer content={recommendation} />
            </div>
            
            {/* Divider */}
            <div style={{ height: 1, background: "var(--border)", margin: "10px 0" }} />
            
            {/* Chat History */}
            {chatHistory.length > 0 && (
              <div style={{ display: "flex", flexDirection: "column", gap: 12, paddingBottom: 10 }}>
                {chatHistory.map((msg, idx) => (
                  <div key={idx} style={{ 
                    alignSelf: msg.role === "user" ? "flex-end" : "flex-start",
                    background: msg.role === "user" ? "linear-gradient(135deg, var(--accent), var(--accent-2))" : "rgba(139,92,246,0.08)",
                    color: msg.role === "user" ? "white" : "var(--text-secondary)",
                    padding: "10px 14px",
                    borderRadius: 14,
                    borderBottomRightRadius: msg.role === "user" ? 4 : 14,
                    borderBottomLeftRadius: msg.role === "assistant" ? 4 : 14,
                    maxWidth: "85%",
                    fontSize: 14,
                    lineHeight: 1.5
                  }}>
                    {msg.role === "assistant" ? <MarkdownRenderer content={msg.content} /> : msg.content}
                  </div>
                ))}
                {isChatLoading && (
                   <div style={{ alignSelf: "flex-start", background: "rgba(139,92,246,0.08)", padding: "10px 14px", borderRadius: 14, borderBottomLeftRadius: 4 }}>
                     <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2 }} />
                   </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Chat Input (always fixed at bottom when success) */}
      {state === "success" && (
        <div style={{ 
          marginTop: "auto", 
          paddingTop: 16, 
          display: "flex", 
          gap: 10,
          borderTop: "1px solid var(--border)",
          background: "var(--header-bg)"
        }}>
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSendChat()}
            placeholder="Запитати AI Copilot..."
            style={{
              flex: 1,
              background: "var(--bg-modal)",
              border: "1px solid var(--border)",
              borderRadius: 20,
              padding: "10px 16px",
              color: "var(--text-primary)",
              fontSize: 14,
              outline: "none",
            }}
          />
          <button 
            onClick={handleSendChat}
            disabled={isChatLoading || !chatInput.trim()}
            style={{
              width: 42,
              height: 42,
              borderRadius: 20,
              background: "linear-gradient(135deg, var(--accent), var(--accent-2))",
              border: "none",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              opacity: (isChatLoading || !chatInput.trim()) ? 0.5 : 1
            }}
          >
            <Send size={18} color="white" style={{ marginLeft: -2 }} />
          </button>
        </div>
      )}
    </div>
  );
}
