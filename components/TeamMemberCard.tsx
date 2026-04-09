"use client";

import { useDroppable } from "@dnd-kit/core";
import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { TeamMember, Task } from "@/types/team";
import StatusBadge from "./StatusBadge";
import { Clock, Layers, GripVertical } from "lucide-react";

const progressColor: Record<TeamMember["status"], string> = {
  overloaded: "linear-gradient(90deg, #f87171, #fb923c)",
  optimal: "linear-gradient(90deg, #34d399, #059669)",
  bench: "linear-gradient(90deg, #64748b, #94a3b8)",
};

function DraggableTask({ task, memberId }: { task: Task; memberId: number }) {
  const taskId = `${memberId}||${task.task_name}`;
  
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: taskId,
    data: {
      task,
      fromMemberId: memberId,
    },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.4 : 1,
    zIndex: isDragging ? 100 : 1,
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
    padding: "6px 8px",
    background: "var(--bg-modal)",
    border: "1px solid var(--border)",
    borderRadius: 8,
    cursor: "grab",
    ...(isDragging ? { boxShadow: "0 10px 20px rgba(0,0,0,0.2)" } : {})
  };

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}>
      <GripVertical size={12} color="var(--text-muted)" style={{ cursor: "grab" }} />
      <p style={{ fontSize: 12, color: "var(--text-secondary)", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {task.task_name}
      </p>
      <span
        style={{
          fontSize: 11,
          color: "var(--text-muted)",
          display: "flex",
          alignItems: "center",
          gap: 3,
          flexShrink: 0,
        }}
      >
        <Clock size={10} />
        {task.estimated_hours_left}г
      </span>
    </div>
  );
}

type Props = { member: TeamMember; capacity: number };

export default function TeamMemberCard({ member, capacity }: Props) {
  const { isOver, setNodeRef } = useDroppable({
    id: member.id,
    data: { member },
  });

  const pct = Math.min((member.logged_hours_this_week / capacity) * 100, 100);
  const over = member.logged_hours_this_week > capacity;

  return (
    <div 
      ref={setNodeRef} 
      className="glass-card" 
      style={{ 
        padding: "18px 20px",
        border: isOver ? "2px dashed var(--accent)" : "1px solid transparent",
        transition: "border 0.2s ease"
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", justifyItems: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div style={{ flex: 1 }}>
          <p style={{ fontWeight: 600, fontSize: 15, color: "var(--text-primary)", marginBottom: 6 }}>
            {member.name}
          </p>
          <StatusBadge status={member.status} />
        </div>
        <div style={{ textAlign: "right" }}>
          <p
            style={{
              fontSize: 22,
              fontWeight: 700,
              color: over ? "var(--overloaded)" : "var(--text-primary)",
              lineHeight: 1,
            }}
          >
            {member.logged_hours_this_week}
            <span style={{ fontSize: 13, fontWeight: 400, color: "var(--text-muted)", marginLeft: 2 }}>
              /{capacity}г
            </span>
          </p>
          {over && (
            <p style={{ fontSize: 11, color: "var(--overloaded)", marginTop: 3 }}>
              +{member.logged_hours_this_week - capacity}г понад норму
            </p>
          )}
        </div>
      </div>

      {/* Progress bar */}
      <div className="progress-track" style={{ marginBottom: 14 }}>
        <div
          className="progress-fill"
          style={{
            width: `${pct}%`,
            background: progressColor[member.status],
          }}
        />
      </div>

      {/* Skills */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 14 }}>
        {member.skills.map((skill) => (
          <span
            key={skill}
            style={{
              fontSize: 11,
              padding: "3px 9px",
              borderRadius: 99,
              background: "rgba(139,92,246,0.12)",
              color: "#a78bfa",
              border: "1px solid rgba(139,92,246,0.2)",
            }}
          >
            {skill}
          </span>
        ))}
      </div>

      {/* Tasks */}
      <div style={{ borderTop: "1px solid var(--border)", paddingTop: 12 }}>
        <p
          style={{
            fontSize: 11,
            color: "var(--text-muted)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            marginBottom: 8,
            display: "flex",
            alignItems: "center",
            gap: 5,
          }}
        >
          <Layers size={11} /> Задачі ({member.current_tasks.length})
        </p>
        <div style={{ display: "flex", flexDirection: "column", gap: 5, minHeight: 10 }}>
          {member.current_tasks.map((task) => (
            <DraggableTask key={task.task_name} task={task} memberId={member.id} />
          ))}
          {member.current_tasks.length === 0 && (
             <div style={{ padding: "8px", textAlign: "center", border: "1px dashed var(--border)", borderRadius: 8, fontSize: 12, color: "var(--text-muted)" }}>
               Перетягніть задачі сюди
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
