"use client";

import React, { useMemo } from "react";
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { TeamData } from "@/types/team";

interface SkillsRadarChartProps {
  teamData: TeamData;
}

export function SkillsRadarChart({ teamData }: SkillsRadarChartProps) {
  // Агрегація навичок
  const chartData = useMemo(() => {
    if (!teamData || !teamData.members) return [];

    const skillCounts: Record<string, number> = {};

    teamData.members.forEach((member) => {
      member.skills.forEach((skill) => {
        skillCounts[skill] = (skillCounts[skill] || 0) + 1;
      });
    });

    const data = Object.keys(skillCounts).map((skill) => ({
      subject: skill,
      A: skillCounts[skill],
      fullMark: teamData.members.length,
    }));

    // Recharts потребує мінімум 3 точки (кут) для нормального радару
    // Якщо навичок менше 3, додамо пусті для візуальної коректності
    while (data.length > 0 && data.length < 3) {
      data.push({ subject: `Інтеграція ${data.length}`, A: 0, fullMark: teamData.members.length });
    }

    return data;
  }, [teamData]);

  if (chartData.length === 0) {
    return (
      <div style={{ padding: 20, textAlign: "center", color: "var(--text-muted)", fontSize: 12 }}>
        Немає даних про навички для відображення графіка.
      </div>
    );
  }

  return (
    <div style={{ width: "100%", height: 220, position: "relative" }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="70%" data={chartData}>
          <PolarGrid stroke="var(--border)" strokeOpacity={0.6} />
          <PolarAngleAxis
            dataKey="subject"
            tick={{ fill: "var(--text-secondary)", fontSize: 10, fontFamily: "var(--font-inter), sans-serif" }}
          />
          <PolarRadiusAxis angle={30} domain={[0, "auto"]} tick={{ fontSize: 9, fill: "var(--text-muted)" }} />
          <Tooltip
            contentStyle={{
              background: "var(--bg-modal)",
              border: "1px solid var(--border)",
              borderRadius: 8,
              boxShadow: "0 4px 12px rgba(0,0,0,0.2)",
              fontSize: 12,
              color: "var(--text-primary)"
            }}
            itemStyle={{ color: "var(--accent)" }}
          />
          <Radar
            name="Розробників з навичкою"
            dataKey="A"
            stroke="var(--accent)"
            fill="var(--accent)"
            fillOpacity={0.3}
            strokeWidth={2}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
