import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { TeamData } from "@/types/team";
import { GENERATE_TEAM_SYSTEM_PROMPT } from "@/lib/prompts";

export async function POST(req: NextRequest) {
  const { description } = await req.json() as { description: string };

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json(
      { success: false, error: "❌ API ключ Gemini не налаштовано." },
      { status: 500 }
    );
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: GENERATE_TEAM_SYSTEM_PROMPT,
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const prompt = `Згенеруй команду розробників для наступного проєкту: "${description}". Обов'язково створи реалістичний дисбаланс навантаження — мінімум одна людина перевантажена (overloaded) і мінімум одна на bench. Поверни JSON.`;

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    // Parse and validate
    const teamData = JSON.parse(text) as TeamData;

    if (!teamData.members || !Array.isArray(teamData.members) || teamData.members.length === 0) {
      throw new Error("Сгенеровані дані не відповідають очікуваному формату.");
    }

    return NextResponse.json({ success: true, teamData });
  } catch (error) {
    console.error("[generate-team] Gemini API error:", error);
    const message = error instanceof Error ? error.message : "Невідома помилка";
    return NextResponse.json(
      { success: false, error: `Помилка генерації: ${message}` },
      { status: 500 }
    );
  }
}

