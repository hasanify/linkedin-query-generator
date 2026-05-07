import axios from "axios";
import { ROLE_SYSTEM_PROMPT } from "./prompts";

const INVOKE_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const MODEL = "google/gemma-3n-e2b-it";

/**
 * Call NVIDIA NIM API via axios.
 */
async function callAI(systemPrompt: string, userMessage: string): Promise<string[]> {
  const apiKey = process.env.NEXT_NVIDIA_API_KEY;
  if (!apiKey) {
    throw new Error("NEXT_NVIDIA_API_KEY is not defined in environment variables.");
  }

  try {
    const response = await axios.post(
      INVOKE_URL,
      {
        model: MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userMessage },
        ],
        temperature: 0.2,
        max_tokens: 1024,
        stream: false,
      },
      {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          Accept: "application/json",
        },
      }
    );

    const raw = response.data.choices?.[0]?.message?.content;
    if (!raw || typeof raw !== "string") {
      console.error("NVIDIA API returned empty or invalid content:", raw);
      return [];
    }

    // Strip markdown code fences if the model wraps the JSON
    const clean = raw.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];

  } catch (error: any) {
    console.error(`lib/ai: Error calling NVIDIA NIM (${MODEL}):`, error.response?.data || error.message);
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
