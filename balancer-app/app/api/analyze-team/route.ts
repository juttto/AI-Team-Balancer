import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextRequest, NextResponse } from "next/server";
import { TeamData, AnalyzeResponse } from "@/types/team";
import { SYSTEM_PROMPT, buildUserPrompt } from "@/lib/prompts";

const TIMEOUT_MS = 60_000;

export async function POST(req: NextRequest) {
  let teamData: TeamData;

  try {
    teamData = await req.json();
  } catch {
    return NextResponse.json<AnalyzeResponse>(
      { success: false, recommendation: "Невалідний JSON у тілі запиту." },
      { status: 400 }
    );
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "your_gemini_api_key_here") {
    return NextResponse.json<AnalyzeResponse>(
      { success: false, recommendation: "❌ API ключ Gemini не налаштовано. Додайте GEMINI_API_KEY у файл .env.local" },
      { status: 500 }
    );
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction: SYSTEM_PROMPT,
    });

    const userPrompt = buildUserPrompt(teamData);
    const resultPromise = model.generateContent(userPrompt);

    const result = await Promise.race([
      resultPromise,
      new Promise<never>((_, reject) =>
        controller.signal.addEventListener("abort", () =>
          reject(new Error("Timeout: Gemini API не відповів за 20 секунд"))
        )
      ),
    ]);

    clearTimeout(timeoutId);

    const text = result.response.text();

    return NextResponse.json<AnalyzeResponse>({
      success: true,
      recommendation: text,
    });
  } catch (error) {
    console.error("[analyze-team] Gemini API error:", error);
    const message = error instanceof Error ? error.message : "Невідома помилка";
    return NextResponse.json<AnalyzeResponse>(
      { success: false, recommendation: `## ❌ Помилка Gemini API\n\n${message}` },
      { status: 500 }
    );
  }
}

