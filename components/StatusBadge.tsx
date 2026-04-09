import { TeamMember } from "@/types/team";

type Props = { status: TeamMember["status"] };

const config = {
  overloaded: {
    label: "Перевантажений",
    dot: "bg-red-400",
    style: {
      background: "var(--overloaded-bg)",
      color: "var(--overloaded)",
      border: "1px solid rgba(248,113,113,0.25)",
    },
  },
  optimal: {
    label: "Оптимально",
    dot: "bg-emerald-400",
    style: {
      background: "var(--optimal-bg)",
      color: "var(--optimal)",
      border: "1px solid rgba(52,211,153,0.25)",
    },
  },
  bench: {
    label: "Вільний",
    dot: "bg-slate-400",
    style: {
      background: "var(--bench-bg)",
      color: "var(--bench)",
      border: "1px solid rgba(148,163,184,0.2)",
    },
  },
};

export default function StatusBadge({ status }: Props) {
  const { label, dot, style } = config[status];
  return (
    <span
      style={{
        ...style,
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "3px 10px",
        borderRadius: "99px",
        fontSize: "12px",
        fontWeight: 500,
      }}
    >
      <span
        className={`${dot} pulse-dot`}
        style={{ width: 7, height: 7, borderRadius: "50%", display: "inline-block" }}
      />
      {label}
    </span>
  );
}
