import { NextRequest, NextResponse } from "next/server";

// ═══════════════════════════════════════════════════════════════════════════
// SMART HYBRID PREDICTION API
// Primary: Gemini FREE API
// Fallback: Local Pattern Engine (when quota exhausted)
// ═══════════════════════════════════════════════════════════════════════════

interface HistoryItem {
  size: "BIG" | "SMALL";
  number: number;
  color: "RED" | "GREEN" | "VIOLET";
}

// ─────────────────────────────────────────────────────────────────────────────
// LOCAL PATTERN ENGINE (Fallback - 100% Offline)
// ─────────────────────────────────────────────────────────────────────────────
function localPatternEngine(history: HistoryItem[], currentNumber: number) {
  const recentSizes = history.slice(0, 5).map((h) => h.size);
  const bigCount = recentSizes.filter((s) => s === "BIG").length;
  const lastSize = history[0]?.size;

  // Streak detection
  let streak = 1;
  for (let i = 1; i < Math.min(5, history.length); i++) {
    if (history[i].size === lastSize) streak++;
    else break;
  }

  // Oscillation detection
  let alternations = 0;
  for (let i = 0; i < Math.min(6, history.length - 1); i++) {
    if (history[i].size !== history[i + 1].size) alternations++;
  }
  const oscillationStrength =
    history.length > 1 ? alternations / Math.min(6, history.length - 1) : 0;

  let predictedSize: "BIG" | "SMALL";
  let reasoning: string;
  let confidence: number;

  // Decision logic
  if (streak >= 3) {
    // Streak reversal
    predictedSize = lastSize === "BIG" ? "SMALL" : "BIG";
    confidence = 72 + streak * 3;
    reasoning = `${streak}-streak detected, reversal expected`;
  } else if (oscillationStrength > 0.7) {
    // Oscillation pattern
    predictedSize = lastSize === "BIG" ? "SMALL" : "BIG";
    confidence = 70 + Math.round(oscillationStrength * 15);
    reasoning = `Oscillation pattern active`;
  } else if (bigCount >= 4) {
    // Mean reversion from BIG
    predictedSize = "SMALL";
    confidence = 71;
    reasoning = `Mean reversion from BIG cluster`;
  } else if (bigCount <= 1) {
    // Mean reversion from SMALL
    predictedSize = "BIG";
    confidence = 71;
    reasoning = `Mean reversion from SMALL cluster`;
  } else {
    // Default: opposite of current
    predictedSize = currentNumber <= 4 ? "BIG" : "SMALL";
    confidence = 65;
    reasoning = `Pattern analysis suggests flip`;
  }

  // Color prediction
  let predictedColor: "RED" | "GREEN" | "VIOLET";
  const rand = Math.random();
  if (predictedSize === "BIG") {
    predictedColor = rand > 0.2 ? "RED" : "VIOLET";
  } else {
    predictedColor = rand > 0.2 ? "GREEN" : "VIOLET";
  }

  return {
    size: predictedSize,
    color: predictedColor,
    confidence: Math.min(92, confidence),
    reasoning: reasoning,
    source: "LOCAL_ENGINE",
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// GEMINI API CALL (FREE Tier)
// ─────────────────────────────────────────────────────────────────────────────
async function callGeminiAPI(history: HistoryItem[], currentNumber: number) {
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    throw new Error("NO_API_KEY");
  }

  const recentHistory = history.slice(0, 12);
  const stream = recentHistory.map((h) => `${h.size}(${h.number})`).join(" > ");

  const prompt = `You are a WinGo 30S game pattern analyst.

GAME RULES:
- Numbers 0-4 = SMALL
- Numbers 5-9 = BIG
- Colors: 0,5 = VIOLET | Even = RED | Odd = GREEN

RECENT RESULTS (newest first):
${stream || "No history yet"}

LAST NUMBER: ${currentNumber}

Analyze patterns (streaks, oscillations, clusters) and predict NEXT outcome.

RESPOND WITH ONLY VALID JSON (no markdown, no explanation):
{"size":"BIG or SMALL","color":"RED or GREEN or VIOLET","confidence":70-90,"reasoning":"max 10 words"}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 150,
        },
      }),
    },
  );

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    console.log(errorData);
    // Check for quota exceeded (429) or other errors
    if (response.status === 429) {
      throw new Error("QUOTA_EXCEEDED");
    }
    if (response.status === 403) {
      throw new Error("API_KEY_INVALID");
    }
    throw new Error(`API_ERROR_${response.status}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "";

  // Extract JSON from response
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    const parsed = JSON.parse(jsonMatch[0]);
    return {
      size: parsed.size,
      color: parsed.color,
      confidence: parsed.confidence,
      reasoning: parsed.reasoning,
      source: "GEMINI_AI",
    };
  }

  throw new Error("INVALID_RESPONSE");
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN API ROUTE - Smart Hybrid System
// ─────────────────────────────────────────────────────────────────────────────
export async function POST(request: NextRequest) {
  try {
    const { history, currentNumber } = await request.json();

    // TRY GEMINI FIRST (FREE Tier)
    try {
      const geminiResult = await callGeminiAPI(history, currentNumber);

      return NextResponse.json({
        ...geminiResult,
        apiStatus: "GEMINI_ACTIVE",
      });
    } catch (geminiError: unknown) {
      const error =
        geminiError instanceof Error
          ? geminiError
          : new Error(String(geminiError));
      console.log("Gemini Error:", error.message);

      // FALLBACK TO LOCAL ENGINE
      const localResult = localPatternEngine(history, currentNumber);

      let apiStatus = "LOCAL_FALLBACK";
      let errorReason = "";

      if (error.message === "QUOTA_EXCEEDED") {
        apiStatus = "QUOTA_EXCEEDED";
        errorReason = "Daily limit reached, using Local Engine";
      } else if (error.message === "NO_API_KEY") {
        apiStatus = "NO_API_KEY";
        errorReason = "API key not configured";
      } else if (error.message === "API_KEY_INVALID") {
        apiStatus = "API_KEY_INVALID";
        errorReason = "Invalid API key";
      } else {
        errorReason = "API temporarily unavailable";
      }

      return NextResponse.json({
        ...localResult,
        apiStatus,
        errorReason,
      });
    }
  } catch (error: unknown) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error";
    console.error("API Route Error:", errorMessage);

    // Ultimate fallback
    return NextResponse.json({
      size: "BIG",
      color: "RED",
      confidence: 55,
      reasoning: "System error, default prediction",
      source: "ERROR_FALLBACK",
      apiStatus: "ERROR",
    });
  }
}
