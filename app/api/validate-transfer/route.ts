import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { Task, TeamMember } from "@/types/team";
import { VALIDATION_SYSTEM_PROMPT } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { task, fromMember, toMember } = body as {
    task: Task;
    fromMember: TeamMember;
    toMember: TeamMember;
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json({
      success: true,
      validation: { isValid: true, message: "⚠️ API ключ не налаштовано, валідацію пропущено." },
    });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: VALIDATION_SYSTEM_PROMPT,
      generationConfig: { responseMimeType: "application/json" },
    });

    const prompt = `Оціни перенесення задачі "${task.task_name}" (${task.estimated_hours_left} год) від ${fromMember.name} (навички: ${fromMember.skills.join(", ")}, статус: ${fromMember.status}) на ${toMember.name} (навички: ${toMember.skills.join(", ")}, статус: ${toMember.status}, відпрацьовано: ${toMember.logged_hours_this_week} год). Чи є ризики?`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();
    const parsed = JSON.parse(text);

    return NextResponse.json({ success: true, validation: parsed });
  } catch (error) {
    console.error("[validate] Gemini API error:", error);
    return NextResponse.json({
      success: true,
      validation: { isValid: true, message: "AI валідатор тимчасово недоступний, перенесення дозволено." },
    });
  }
}

