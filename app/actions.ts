"use server";

import { normalizeLocation } from "@/lib/normalize";
import { getRoleVariants } from "@/lib/ai";
import { getLibraryLocationVariants } from "@/lib/locations";
import { buildQueries } from "@/lib/build-queries";

export interface GenerateQueryInput {
  role: string;
  location: string;
  before?: string; // YYYY-MM-DD
  after?: string;  // YYYY-MM-DD
}

export interface GenerateQueryResult {
  queries: string[];
  error?: string;
}

/**
 * Server Action to orchestrate query generation.
 * Normalizes input, fetches AI variants (cached for roles), and builds queries.
 */
export async function generateQueries(
  input: GenerateQueryInput
): Promise<GenerateQueryResult> {
  try {
    const { role, before, after } = input;

    if (!role || !input.location) {
      return { queries: [], error: "Role and location are required." };
    }

    // 1. Normalize and get location variants via library
    const canonicalLocation = normalizeLocation(input.location);
    const locationVariants = await getLibraryLocationVariants(canonicalLocation);

    // 2. Fetch role variants via AI (Llama 3.1)
    const roleVariants = await getRoleVariants(role.toLowerCase().trim());

    if (locationVariants.length === 0 || roleVariants.length === 0) {
      return {
        queries: [],
        error: "Could not generate variants. Try rephrasing the role or location.",
      };
    }

    // 3. Construct queries deterministically
    const queries = buildQueries(roleVariants, locationVariants, before, after);
    return { queries };

  } catch (err) {
    console.error("Server Action Error:", err);
    return {
      queries: [],
      error: err instanceof Error ? err.message : "An unexpected error occurred.",
    };
  }
}
