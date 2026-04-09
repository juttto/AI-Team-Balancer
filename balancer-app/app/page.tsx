"use client";

import { useState, useEffect } from "react";
import { Zap, Users, AlertTriangle, CheckCircle, Coffee, Sun, Moon, FileJson, X, Save, Info, Wand2 } from "lucide-react";
import defaultTeamData from "@/data/team_data.json";
import { TeamData, AnalyzeResponse, Task } from "@/types/team";
import TeamMemberCard from "@/components/TeamMemberCard";
import AnalysisPanel from "@/components/AnalysisPanel";
import { SkillsRadarChart } from "@/components/SkillsRadarChart";
import { DndContext, DragEndEvent, closestCorners } from "@dnd-kit/core";
import { Toaster, toast } from "sonner";

type UIState = "idle" | "loading" | "success";
type Theme = "dark" | "light";

const SCHEMA_HINT = `// Формат JSON для ваших даних:
{
  "team_name": "Назва команди",
  "sprint_capacity_hours_per_person": 40,
  "members": [ ... ]
}`;

const EXAMPLE_PROMPTS = [
  "Стартап з 5 людей на React, Node.js і AWS",
  "Мобільна команда з 4 людей: iOS, Android, Backend",
  "ML-команда з 6 людей: Python, TensorFlow, DevOps",
  "Фінтех-стартап з 3 людей на Vue.js і Django",
];

export default function HomePage() {
  const [teamData, setTeamData] = useState<TeamData>(defaultTeamData as TeamData);
  const [uiState, setUiState] = useState<UIState>("idle");
  const [recommendation, setRecommendation] = useState("");
  const [theme, setTheme] = useState<Theme>("dark");

  // JSON editor modal
  const [modalOpen, setModalOpen] = useState(false);
  const [jsonDraft, setJsonDraft] = useState("");
  const [jsonError, setJsonError] = useState("");

  // Generate team modal
  const [genModalOpen, setGenModalOpen] = useState(false);
  const [genDescription, setGenDescription] = useState("");
  const [genLoading, setGenLoading] = useState(false);
  const [genError, setGenError] = useState("");

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  // JSON Modal
  const openModal = () => {
    setJsonDraft(JSON.stringify(teamData, null, 2));
    setJsonError("");
    setModalOpen(true);
  };
  const closeModal = () => { setModalOpen(false); setJsonError(""); };

  const applyJson = () => {
    const stripped = jsonDraft.replace(/\/\/[^\n]*/g, "");
    try {
      const parsed = JSON.parse(stripped) as TeamData;
      if (!parsed.members || !Array.isArray(parsed.members)) {
        setJsonError('Помилка: поле "members" має бути масивом.');
        return;
      }
      setTeamData(parsed);
      setUiState("idle");
      setRecommendation("");
      setModalOpen(false);
      setJsonError("");
    } catch (e) {
      setJsonError(`Невалідний JSON: ${(e as Error).message}`);
    }
  };

  // Generate Team Modal
  const openGenModal = () => { setGenDescription(""); setGenError(""); setGenModalOpen(true); };
  const closeGenModal = () => { setGenModalOpen(false); setGenError(""); };

  const handleGenerate = async () => {
    if (!genDescription.trim()) { setGenError("Будь ласка, опишіть команду."); return; }
    setGenLoading(true);
    setGenError("");
    try {
      const res = await fetch("/api/generate-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: genDescription.trim() }),
        signal: AbortSignal.timeout(30000),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error || "Невідома помилка");
      setTeamData(data.teamData as TeamData);
      setUiState("idle");
      setRecommendation("");
      setGenModalOpen(false);
      toast.success(`✨ Команду "${data.teamData.team_name}" успішно згенеровано!`);
    } catch (e) {
      setGenError(`Помилка: ${(e as Error).message}`);
    } finally {
      setGenLoading(false);
    }
  };

  // Analyze
  const handleAnalyze = async () => {
    setUiState("loading");
    try {
      const res = await fetch("/api/analyze-team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(teamData),
        signal: AbortSignal.timeout(65000),
      });
      const json: AnalyzeResponse = await res.json();
      setRecommendation(json.recommendation);
      setUiState("success");
    } catch {
      setRecommendation("## ⚠️ Помилка з'єднання\n\nНе вдалося отримати відповідь від сервера.");
      setUiState("success");
    }
  };

  // DND
  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const fromMemberId = active.data.current?.fromMemberId as number;
    const task = active.data.current?.task as Task;
    const toMemberId = over.id as number;
    if (fromMemberId === toMemberId) return;

    const fromMember = teamData.members.find((m) => m.id === fromMemberId)!;
    const toMember = teamData.members.find((m) => m.id === toMemberId)!;

    setTeamData((prev) => ({
      ...prev,
      members: prev.members.map((m) => {
        if (m.id === fromMemberId) return { ...m, current_tasks: m.current_tasks.filter((t) => t.task_name !== task.task_name), logged_hours_this_week: m.logged_hours_this_week - task.estimated_hours_left };
        if (m.id === toMemberId) return { ...m, current_tasks: [...m.current_tasks, task], logged_hours_this_week: m.logged_hours_this_week + task.estimated_hours_left };
        return m;
      }),
    }));

    toast.promise(
      fetch("/api/validate-transfer", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ task, fromMember, toMember }) }).then((r) => r.json()),
      {
        loading: "AI аналізує перенесення...",
        success: (data) => data.validation?.isValid ? `✅ ${data.validation.message}` : `⚠️ Увага: ${data.validation?.message}`,
        error: "Помилка валідації.",
      }
    );
  };

  const stats = {
    overloaded: teamData.members.filter((m) => m.status === "overloaded").length,
    optimal: teamData.members.filter((m) => m.status === "optimal").length,
    bench: teamData.members.filter((m) => m.status === "bench").length,
  };

  return (
    <DndContext onDragEnd={handleDragEnd} collisionDetection={closestCorners}>
      <Toaster position="bottom-right" richColors />
      <div className="app-root" style={{ height: "100vh", display: "flex", flexDirection: "column", position: "relative", zIndex: 1 }}>
        <div aria-hidden style={{ position: "fixed", top: "-20%", left: "-10%", width: 600, height: 600, borderRadius: "50%", background: "radial-gradient(circle, var(--accent-glow) 0%, transparent 70%)", pointerEvents: "none", transition: "background 0.3s" }} />
        <div aria-hidden style={{ position: "fixed", bottom: "-20%", right: "-10%", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)", pointerEvents: "none" }} />

        {/* HEADER */}
        <header style={{ padding: "12px 20px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between", background: "var(--header-bg)", backdropFilter: "blur(16px)", flexShrink: 0, transition: "background 0.3s", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg, #7c3aed, #4f46e5)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 0 16px var(--accent-glow)", flexShrink: 0 }}>
              <Zap size={17} color="white" fill="white" />
            </div>
            <div>
              <h1 className="gradient-text" style={{ fontSize: 16, fontWeight: 700, lineHeight: 1 }}>AI Team Balancer</h1>
              <p style={{ fontSize: 11, color: "var(--text-muted)" }}>{teamData.team_name} · {teamData.members.length} учасників</p>
            </div>
          </div>

          <div className="header-stats" style={{ display: "flex", gap: 6, flex: 1, justifyContent: "center" }}>
            <StatChip icon={<AlertTriangle size={11} />} value={stats.overloaded} label="перевантажених" color="var(--overloaded)" bg="var(--overloaded-bg)" />
            <StatChip icon={<CheckCircle size={11} />} value={stats.optimal} label="оптимально" color="var(--optimal)" bg="var(--optimal-bg)" />
            <StatChip icon={<Coffee size={11} />} value={stats.bench} label="вільних" color="var(--bench)" bg="var(--bench-bg)" />
          </div>

          <div className="header-actions" style={{ display: "flex", gap: 8, alignItems: "center", flexShrink: 0 }}>
            {/* Generate team button */}
            <button
              id="generate-team-btn"
              onClick={openGenModal}
              title="Згенерувати нову команду за допомогою AI"
              style={{ display: "flex", alignItems: "center", gap: 6, padding: "7px 14px", borderRadius: 10, background: "linear-gradient(135deg, rgba(139,92,246,0.2), rgba(99,102,241,0.2))", border: "1px solid rgba(139,92,246,0.3)", color: "var(--accent)", fontWeight: 600, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}
            >
              <Wand2 size={14} />
              <span className="btn-label-lg">Згенерувати</span>
            </button>
            <button id="edit-data-btn" className="btn-icon" onClick={openModal} title="Редагувати дані команди">
              <FileJson size={15} />
            </button>
            <button id="theme-toggle-btn" className="btn-icon" onClick={toggleTheme} title="Змінити тему" aria-label={`Переключити на ${theme === "dark" ? "світлу" : "темну"} тему`}>
              {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </header>

        {/* MAIN SPLIT */}
        <main className="split-grid" style={{ flex: 1, display: "grid", gridTemplateColumns: "1fr 1fr", overflow: "hidden" }}>
          {/* LEFT — Team */}
          <section className="left-panel" style={{ borderRight: "1px solid var(--border)", overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div style={{ padding: "12px 20px 10px", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
              <Users size={14} color="var(--text-muted)" />
              <p style={{ fontSize: 13, fontWeight: 600, color: "var(--text-secondary)" }}>Команда</p>
              <span style={{ marginLeft: "auto", fontSize: 11, color: "var(--text-muted)" }}>Норма: {teamData.sprint_capacity_hours_per_person} год/тиж</span>
            </div>

            <div className="left-panel-inner" style={{ flex: 1, overflowY: "auto", padding: "14px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ marginBottom: 10 }}>
                <p style={{ fontSize: 12, fontWeight: 600, color: "var(--text-muted)", marginBottom: 8, textAlign: "center" }}>Компетенції команди</p>
                <SkillsRadarChart teamData={teamData} />
              </div>

              {teamData.members.map((member) => (
                <TeamMemberCard key={member.id} member={member} capacity={teamData.sprint_capacity_hours_per_person} />
              ))}

              <button id="analyze-btn" className="btn-analyze" onClick={handleAnalyze} disabled={uiState === "loading"} style={{ marginTop: 4 }}>
                {uiState === "loading" ? (
                  <><span style={{ width: 16, height: 16, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "white", borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block" }} />Аналізуємо...</>
                ) : (
                  <><Zap size={16} fill="white" />{uiState === "success" ? "Проаналізувати знову" : "Проаналізувати команду"}</>
                )}
              </button>
            </div>
          </section>

          {/* RIGHT — AI */}
          <section className="right-panel" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
            <div className="right-panel-inner" style={{ flex: 1, overflow: "hidden", padding: "16px 20px", display: "flex", flexDirection: "column" }}>
              <AnalysisPanel state={uiState} recommendation={recommendation} teamData={teamData} />
            </div>
          </section>
        </main>

        {/* ─── GENERATE TEAM MODAL ─── */}
        {genModalOpen && (
          <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) closeGenModal(); }}>
            <div className="modal-in modal-box" style={{ background: "var(--bg-modal)", border: "1px solid var(--border)", borderRadius: 20, padding: 24, width: "100%", maxWidth: 540, boxShadow: "0 24px 60px rgba(0,0,0,0.4)", display: "flex", flexDirection: "column", gap: 16 }}>
              {/* Modal header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: "linear-gradient(135deg, rgba(139,92,246,0.3), rgba(99,102,241,0.3))", border: "1px solid rgba(139,92,246,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <Wand2 size={18} color="var(--accent)" />
                  </div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary)" }}>Генератор команди</p>
                    <p style={{ fontSize: 12, color: "var(--text-muted)" }}>AI створить реалістичну команду для демо</p>
                  </div>
                </div>
                <button className="btn-icon" onClick={closeGenModal} style={{ padding: "6px 8px" }}><X size={16} /></button>
              </div>

              {/* Info */}
              <div style={{ padding: "10px 14px", borderRadius: 10, background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.15)" }}>
                <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.6 }}>
                  Опишіть команду, яку треба згенерувати. Gemini створить реалістичні профілі з навичками, задачами та <strong style={{ color: "var(--overloaded)" }}>навмисним дисбалансом</strong>, щоб показати роботу балансера.
                </p>
              </div>

              {/* Example chips */}
              <div>
                <p style={{ fontSize: 11, color: "var(--text-muted)", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.06em" }}>Приклади запитів</p>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {EXAMPLE_PROMPTS.map((ex) => (
                    <button
                      key={ex}
                      onClick={() => setGenDescription(ex)}
                      style={{ fontSize: 12, padding: "5px 10px", borderRadius: 99, background: genDescription === ex ? "rgba(139,92,246,0.2)" : "rgba(139,92,246,0.06)", color: genDescription === ex ? "var(--accent)" : "var(--text-muted)", border: `1px solid ${genDescription === ex ? "rgba(139,92,246,0.4)" : "rgba(139,92,246,0.15)"}`, cursor: "pointer", transition: "all 0.15s" }}
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              {/* Text input */}
              <textarea
                id="gen-team-input"
                value={genDescription}
                onChange={(e) => { setGenDescription(e.target.value); setGenError(""); }}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleGenerate(); } }}
                placeholder="Наприклад: Стартап з 4 людей для розробки e-commerce додатку на Next.js та Python..."
                rows={3}
                style={{ resize: "none", background: "var(--bg-modal)", border: "1px solid var(--border)", borderRadius: 12, padding: "12px 14px", color: "var(--text-primary)", fontSize: 14, lineHeight: 1.6, fontFamily: "var(--font-inter), sans-serif", outline: "none" }}
              />

              {genError && (
                <div style={{ padding: "8px 12px", borderRadius: 8, background: "var(--overloaded-bg)", border: "1px solid rgba(248,113,113,0.25)", color: "var(--overloaded)", fontSize: 13 }}>
                  {genError}
                </div>
              )}

              {/* Actions */}
              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button className="btn-icon" onClick={closeGenModal} disabled={genLoading}>Скасувати</button>
                <button
                  id="generate-btn"
                  onClick={handleGenerate}
                  disabled={genLoading || !genDescription.trim()}
                  style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 20px", borderRadius: 10, background: "linear-gradient(135deg, var(--accent), var(--accent-2))", border: "none", color: "white", fontWeight: 600, fontSize: 14, cursor: genLoading ? "wait" : "pointer", fontFamily: "var(--font-inter), sans-serif", opacity: (genLoading || !genDescription.trim()) ? 0.7 : 1 }}
                >
                  {genLoading ? (
                    <><span style={{ width: 14, height: 14, border: "2px solid rgba(255,255,255,0.3)", borderTopColor: "white", borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block" }} />Генеруємо...</>
                  ) : (
                    <><Wand2 size={15} />Згенерувати команду</>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── JSON EDITOR MODAL ─── */}
        {modalOpen && (
          <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}>
            <div className="modal-in modal-box" style={{ background: "var(--bg-modal)", border: "1px solid var(--border)", borderRadius: 20, padding: 24, width: "100%", maxWidth: 640, boxShadow: "0 24px 60px rgba(0,0,0,0.4)", display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <div style={{ width: 34, height: 34, borderRadius: 10, background: "rgba(139,92,246,0.15)", border: "1px solid rgba(139,92,246,0.25)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                    <FileJson size={17} color="var(--accent)" />
                  </div>
                  <div>
                    <p style={{ fontWeight: 700, fontSize: 15, color: "var(--text-primary)" }}>Дані команди</p>
                    <p style={{ fontSize: 12, color: "var(--text-muted)" }}>Вставте або відредагуйте JSON</p>
                  </div>
                </div>
                <button id="close-modal-btn" className="btn-icon" onClick={closeModal} style={{ padding: "6px 8px" }}><X size={16} /></button>
              </div>

              <div style={{ display: "flex", gap: 10, padding: "10px 14px", borderRadius: 10, background: "rgba(139,92,246,0.08)", border: "1px solid rgba(139,92,246,0.2)" }}>
                <Info size={15} color="var(--accent)" style={{ flexShrink: 0, marginTop: 2 }} />
                <p style={{ fontSize: 13, color: "var(--text-secondary)", lineHeight: 1.5 }}>
                  Поле <code style={{ background: "rgba(139,92,246,0.15)", color: "var(--accent)", padding: "1px 5px", borderRadius: 4 }}>status</code>: <strong style={{ color: "var(--overloaded)" }}>overloaded</strong>, <strong style={{ color: "var(--optimal)" }}>optimal</strong>, <strong style={{ color: "var(--bench)" }}>bench</strong>
                </p>
              </div>

              <textarea id="json-editor" className="json-textarea" value={jsonDraft} onChange={(e) => { setJsonDraft(e.target.value); setJsonError(""); }} spellCheck={false} placeholder={SCHEMA_HINT} />

              {jsonError && (
                <div style={{ padding: "8px 12px", borderRadius: 8, background: "var(--overloaded-bg)", border: "1px solid rgba(248,113,113,0.25)", color: "var(--overloaded)", fontSize: 13 }}>{jsonError}</div>
              )}

              <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                <button className="btn-icon" onClick={closeModal}>Скасувати</button>
                <button id="apply-json-btn" onClick={applyJson} style={{ display: "flex", alignItems: "center", gap: 7, padding: "8px 18px", borderRadius: 10, background: "linear-gradient(135deg, var(--accent), var(--accent-2))", border: "none", color: "white", fontWeight: 600, fontSize: 14, cursor: "pointer", fontFamily: "var(--font-inter), sans-serif" }}>
                  <Save size={15} />Застосувати
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </DndContext>
  );
}

function StatChip({ icon, value, label, color, bg }: { icon: React.ReactNode; value: number; label: string; color: string; bg: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 5, padding: "5px 11px", borderRadius: 99, background: bg, color, fontSize: 12, fontWeight: 500, border: `1px solid ${color}33`, whiteSpace: "nowrap" }}>
      {icon}
      <strong>{value}</strong>
      <span style={{ opacity: 0.8 }}>{label}</span>
    </div>
  );
}
