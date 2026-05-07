import { OpenRouter } from "@openrouter/sdk";
import { ROLE_SYSTEM_PROMPT } from "./prompts";

const apiKey = process.env.NEXT_OPENROUTER_API_KEY || process.env.OPENROUTER_API_KEY;

const openrouter = new OpenRouter({
  apiKey: apiKey,
});

/**
 * Call OpenRouter API via official SDK.
 */
async function callAI(systemPrompt: string, userMessage: string): Promise<string[]> {
  if (!apiKey) {
    throw new Error("NEXT_OPENROUTER_API_KEY is not defined in environment variables.");
  }

  const response = await openrouter.chat.send({
    chatRequest: {
      model: "meta-llama/llama-3.2-3b-instruct:free",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      temperature: 0.2,
      maxTokens: 400,
    }
  });

  // Extract content from response
  const raw = response.choices?.[0]?.message?.content;
  
  if (!raw || typeof raw !== "string") {
    console.error("AI returned empty or invalid content:", raw);
    return [];
  }

  // Strip markdown code fences if the model wraps the JSON
  const clean = raw.replace(/```json|```/g, "").trim();
  
  try {
    const parsed = JSON.parse(clean);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch (err) {
    console.error("Failed to parse AI response:", clean);
    return [];
  }
}

// ─── Cached wrappers — Next.js 16 "use cache" ────────────────────────────────

/**
 * Fetches role variants from AI, cached by role string.
 */
export async function getRoleVariants(role: string): Promise<string[]> {
  "use cache";
  return callAI(ROLE_SYSTEM_PROMPT, role);
}
