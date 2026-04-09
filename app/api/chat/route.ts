import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { TeamData } from "@/types/team";
import { CHAT_SYSTEM_PROMPT } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { teamData, chatHistory, prompt } = body as {
    teamData: TeamData;
    chatHistory: { role: string; content: string }[];
    prompt: string;
  };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      { success: false, reply: "❌ API ключ Gemini не налаштовано. Додайте GEMINI_API_KEY у .env.local" },
      { status: 500 }
    );
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: CHAT_SYSTEM_PROMPT,
    });

    const promptWithContext = `Поточний стан команди (JSON):
${JSON.stringify(teamData)}

Історія діалогу:
${chatHistory.map((msg) => `[${msg.role.toUpperCase()}]: ${msg.content}`).join("\n")}

Нове запитання користувача:
${prompt}`;

    const result = await model.generateContent(promptWithContext);
    const text = result.response.text();

    return NextResponse.json({ success: true, reply: text });
  } catch (error) {
    console.error("[chat] Gemini API error:", error);
    const message = error instanceof Error ? error.message : "Невідома помилка";
    return NextResponse.json(
      { success: false, reply: `❌ Помилка AI Copilot: ${message}` },
      { status: 500 }
    );
  }
}

