# LinkedIn Boolean Query Generator — Implementation Plan

> Next.js **16** · Server Actions · Two-prompt AI pipeline · `use cache` native caching · Optional `before` / `after` date filters

---

## Next.js 16 — What Changed for This Project

| Topic | Change | Impact on this plan |
|---|---|---|
| **Node.js** | Minimum is now **20.9.0** | Ensure local and CI environments are on Node 20.9+ |
| **TypeScript** | Minimum is now **5.1** | Ensure `tsconfig.json` targets TS 5.1+ |
| **`middleware.ts`** | Renamed to `proxy.ts`, Node.js runtime only | We don't use middleware — no change needed |
| **Async params** | `params` / `searchParams` in pages/layouts must be `await`ed | We don't use route params — no change needed |
| **`use cache` directive** | New native caching primitive, replaces manual `Map` caches | **Replaces `/lib/cache.ts`** entirely — see Step 4 |
| **`revalidateTag()`** | Now requires a second argument (`cacheLife` profile) | We don't call `revalidateTag()` — no change needed |
| **Turbopack** | Default bundler for `next dev` and `next build` | No code changes; builds are faster automatically |
| **`next.config.js`** | Now `next.config.ts` by default | Use `.ts` extension and typed `NextConfig` |
| **React Compiler** | Stable (opt-in via `reactCompiler: true`) | Optional — enable for automatic memoization |

---

## File Structure

```
/app
  /page.tsx                  ← Main UI (Client Component)
  /actions.ts                ← Server Action (orchestrates AI calls + caching)
/lib
  /ai.ts                     ← callAI() + cached wrappers using "use cache"
  /prompts.ts                ← Prompt templates for both AI calls
  /normalize.ts              ← normalizeLocation() helper
  /build-queries.ts          ← Pure query constructor (no AI, no cache)
/components
  QueryForm.tsx              ← Form inputs + submit
  QueryOutput.tsx            ← Displays results, copy + Google buttons
/.env.local                  ← OPENROUTER_API_KEY
/next.config.ts              ← Next.js 16 config (note: .ts not .js)
```

---

## Step 1 — Environment & Config

In `.env.local`:

```env
OPENROUTER_API_KEY=your_key_here
```

`next.config.ts` (Next.js 16 defaults to `.ts`):

```ts
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Required for the "use cache" directive to persist across requests
  cacheComponents: true,

  // Optional: enable React Compiler for automatic memoization
  // reactCompiler: true,

  // Optional: persist Turbopack compiler artifacts across dev restarts
  experimental: {
    turbopackFileSystemCacheForDev: true,
  },
};

export default nextConfig;
```

Verify prerequisites:
```bash
node --version   # must be >= 20.9.0
tsc --version    # must be >= 5.1
```

---

## Step 2 — Prompts (`/lib/prompts.ts`)

Two focused, single-purpose prompts. Each instructs the model to return a raw JSON array — no boolean syntax, no markdown.

```ts
export const LOCATION_SYSTEM_PROMPT = `You are an expert on US geography and LinkedIn profile conventions.

Given a location input (may be a typo, abbreviation, or full name), return a JSON array of
all location strings a LinkedIn user in that location might list on their profile.

Rules:
- Correct typos (e.g. "floria" → Florida)
- Expand abbreviations (e.g. "FL" → Florida)
- Include: full state name, 2-letter abbreviation, 4-6 major cities in that state
- If input is a city, include: city name, metro area name, county name, state name, state abbreviation
- ONLY include locations strictly within the target state/region — no neighboring states
- Return ONLY a raw JSON array of strings — no explanation, no markdown, no code fences
- Example output: ["Florida","FL","Miami","Orlando","Tampa","Jacksonville","Fort Lauderdale","St. Petersburg"]`;

export const ROLE_SYSTEM_PROMPT = `You are an expert on professional titles and LinkedIn profile conventions.

Given a job role or abbreviation, return a JSON array of ALL title variants, credentials,
and related roles a person in that field might list on their LinkedIn profile headline or title.

Rules:
- Expand abbreviations to all known variants (e.g. "rn" → Registered Nurse, RN, BSN RN, BSN,RN, etc.)
- Include specialty sub-roles (ICU RN, ER RN, Travel Nurse, Charge Nurse, etc.)
- Include credential suffixes people append to their name (BSN,RN — with comma, no space)
- Include related adjacent roles at the same level
- For tech roles: include seniority variants (Junior, Senior, Lead, Staff, Principal)
- Return ONLY a raw JSON array of strings — no explanation, no markdown, no code fences
- Example output: ["Registered Nurse","RN","BSN RN","BSN,RN","Staff Nurse","Charge Nurse","Travel Nurse","Float Nurse","ICU RN","ER RN","NICU RN","Med-Surg RN","ADN","LPN","CNA"]`;
```

---

## Step 3 — Normalize (`/lib/normalize.ts`)

Pre-flight typo/abbreviation correction before the location AI call. The canonical name it returns becomes both the AI prompt input and the `"use cache"` key.

```ts
const STATE_MAP: Record<string, string> = {
  // Abbreviations → full name
  al:"Alabama", ak:"Alaska", az:"Arizona", ar:"Arkansas",
  ca:"California", co:"Colorado", ct:"Connecticut", de:"Delaware",
  fl:"Florida", ga:"Georgia", hi:"Hawaii", id:"Idaho",
  il:"Illinois", in:"Indiana", ia:"Iowa", ks:"Kansas",
  ky:"Kentucky", la:"Louisiana", me:"Maine", md:"Maryland",
  ma:"Massachusetts", mi:"Michigan", mn:"Minnesota", ms:"Mississippi",
  mo:"Missouri", mt:"Montana", ne:"Nebraska", nv:"Nevada",
  nh:"New Hampshire", nj:"New Jersey", nm:"New Mexico", ny:"New York",
  nc:"North Carolina", nd:"North Dakota", oh:"Ohio", ok:"Oklahoma",
  or:"Oregon", pa:"Pennsylvania", ri:"Rhode Island", sc:"South Carolina",
  sd:"South Dakota", tn:"Tennessee", tx:"Texas", ut:"Utah",
  vt:"Vermont", va:"Virginia", wa:"Washington", wv:"West Virginia",
  wi:"Wisconsin", wy:"Wyoming", dc:"Washington DC",
  // Common typos
  floria:"Florida", flordia:"Florida",
  califonia:"California", califronia:"California",
  texax:"Texas", georgea:"Georgia",
  illionis:"Illinois", michagan:"Michigan",
  pensylvania:"Pennsylvania",
  "new yok":"New York", "new yourk":"New York",
  "new jersy":"New Jersey",
  "north carilona":"North Carolina",
  "south carilona":"South Carolina",
};

export function normalizeLocation(raw: string): string {
  const key = raw.trim().toLowerCase();
  return STATE_MAP[key] ?? raw.trim();
}
```

---

## Step 4 — AI Helper with `"use cache"` (`/lib/ai.ts`)

Next.js 16 introduces the `"use cache"` directive. Any function marked with it has its return value automatically cached by Next.js, keyed by its arguments. This replaces the manual `Map`-based `/lib/cache.ts` from previous versions entirely.

```ts
import { LOCATION_SYSTEM_PROMPT, ROLE_SYSTEM_PROMPT } from "./prompts";

// ─── Raw OpenRouter fetch ─────────────────────────────────────────────────────
// Not cached directly — called only by the cached wrappers below.

async function callAI(systemPrompt: string, userMessage: string): Promise<string[]> {
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}`,
      "Content-Type": "application/json",
      "HTTP-Referer": "http://localhost:3000",
      "X-Title": "LinkedIn Query Generator",
    },
    body: JSON.stringify({
      model: "meta-llama/llama-3-8b-instruct:free",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user",   content: userMessage },
      ],
      temperature: 0.2,  // low = deterministic JSON output
      max_tokens: 400,
    }),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter error: ${await response.text()}`);
  }

  const data = await response.json();
  const raw: string = data.choices?.[0]?.message?.content ?? "[]";

  // Strip markdown code fences if the model wraps the JSON
  const clean = raw.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(clean);
  return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
}

// ─── Cached wrappers — Next.js 16 "use cache" ────────────────────────────────
//
// "use cache" at the top of a function tells Next.js to cache its return value
// keyed by its arguments. The cache is:
//   - Shared across all concurrent requests (server-wide, not per-user)
//   - Persisted across dev restarts when turbopackFileSystemCacheForDev is on
//   - Automatically deduplicated (concurrent calls with the same key coalesce)
//
// Two separate cached functions = two independent cache dimensions.
// "rn" + Florida and "cna" + Florida share the location cache entry.
// "rn" + Florida and "rn" + Texas share the role cache entry.

export async function getLocationVariants(canonicalLocation: string): Promise<string[]> {
  "use cache";
  return callAI(LOCATION_SYSTEM_PROMPT, canonicalLocation);
}

export async function getRoleVariants(role: string): Promise<string[]> {
  "use cache";
  return callAI(ROLE_SYSTEM_PROMPT, role);
}
```

**Why `"use cache"` beats a manual `Map`:**

| | Manual `Map` (`/lib/cache.ts`) | `"use cache"` (Next.js 16) |
|---|---|---|
| Persists across server restarts | ✗ | ✓ (with Turbopack FS cache) |
| Shared across server instances | ✗ | ✓ (with cache backend) |
| Automatic request deduplication | ✗ | ✓ |
| Zero boilerplate | ✗ | ✓ |
| Requires config | ✗ | `cacheComponents: true` in `next.config.ts` |

---

## Step 5 — Query Constructor (`/lib/build-queries.ts`)

Pure function — no AI, no cache, no side effects. Takes the variant arrays and assembles boolean query strings deterministically. This is also where `before` / `after` are injected, keeping them out of any cache key.

```ts
const EXCLUDES = "-site:linkedin.com/jobs/ -site:linkedin.com/posts/ -site:linkedin.com/company/";

function toOrGroup(variants: string[]): string {
  return variants.map(v => `"${v}"`).join(" OR ");
}

export function buildQueries(
  roleVariants: string[],
  locationVariants: string[],
  before?: string,
  after?: string,
): string[] {
  const dateFilter = [
    after  ? `after:${after}`   : "",
    before ? `before:${before}` : "",
  ].filter(Boolean).join(" ");

  // Location group is identical across all 3 queries (same cached variants)
  const locationGroup = `(${toOrGroup(locationVariants)})`;

  // Chunk role variants into 3 groups (~4-5 per query)
  const chunkSize = Math.ceil(roleVariants.length / 3);
  const chunks: string[][] = [
    roleVariants.slice(0, chunkSize),
    roleVariants.slice(chunkSize, chunkSize * 2),
    roleVariants.slice(chunkSize * 2),
  ].filter(chunk => chunk.length > 0);

  return chunks.map(chunk => {
    const roleGroup = `(${toOrGroup(chunk)})`;
    return [
      "site:linkedin.com/in/",
      roleGroup,
      locationGroup,
      EXCLUDES,
      dateFilter,
    ].filter(Boolean).join(" ");
  });
}
```

---

## Step 6 — Server Action (`/app/actions.ts`)

Thin orchestrator: normalize → fetch variants in parallel (both `"use cache"` backed) → build queries.

```ts
"use server";

import { normalizeLocation } from "@/lib/normalize";
import { getLocationVariants, getRoleVariants } from "@/lib/ai";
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

export async function generateQueries(
  input: GenerateQueryInput
): Promise<GenerateQueryResult> {
  try {
    const { role, before, after } = input;

    // 1. Normalize: correct typos + expand abbreviations to canonical name
    //    This canonical name becomes the cache key for getLocationVariants
    const canonicalLocation = normalizeLocation(input.location);

    // 2. Fetch variants in parallel
    //    "use cache" handles deduplication and persistence automatically.
    //    Zero AI calls if both are cached. One call if one is cached.
    const [locationVariants, roleVariants] = await Promise.all([
      getLocationVariants(canonicalLocation),
      getRoleVariants(role.toLowerCase().trim()),
    ]);

    if (locationVariants.length === 0 || roleVariants.length === 0) {
      return {
        queries: [],
        error: "Could not generate variants. Try rephrasing the role or location.",
      };
    }

    // 3. Construct queries deterministically in code
    //    The model never touches boolean syntax.
    //    before/after are injected here, not cached.
    const queries = buildQueries(roleVariants, locationVariants, before, after);
    return { queries };

  } catch (err) {
    return {
      queries: [],
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
}
```

---

## Step 7 — Form Component (`/components/QueryForm.tsx`)

```tsx
"use client";

import { useState, useTransition } from "react";
import { generateQueries, GenerateQueryResult } from "@/app/actions";

interface Props {
  onResult: (result: GenerateQueryResult) => void;
}

export default function QueryForm({ onResult }: Props) {
  const [isPending, startTransition] = useTransition();
  const [role, setRole] = useState("");
  const [location, setLocation] = useState("");
  const [after, setAfter] = useState("");
  const [before, setBefore] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!role.trim() || !location.trim()) return;

    startTransition(async () => {
      const result = await generateQueries({
        role: role.trim(),
        location: location.trim(),
        after: after || undefined,
        before: before || undefined,
      });
      onResult(result);
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <div>
        <label>Job Role / Title</label>
        <input
          type="text"
          value={role}
          onChange={(e) => setRole(e.target.value)}
          placeholder="e.g. rn, Registered Nurse, Software Engineer"
          required
        />
      </div>

      <div>
        <label>Location</label>
        <input
          type="text"
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="e.g. FL, floria, Florida, Miami"
          required
        />
      </div>

      {/* Date filters hidden in <details> to keep form clean by default */}
      <details>
        <summary>Date filters (optional)</summary>

        <div>
          <label>Profiles updated after</label>
          <input
            type="date"
            value={after}
            onChange={(e) => setAfter(e.target.value)}
          />
        </div>

        <div>
          <label>Profiles updated before</label>
          <input
            type="date"
            value={before}
            onChange={(e) => setBefore(e.target.value)}
          />
        </div>
      </details>

      <button type="submit" disabled={isPending}>
        {isPending ? "Generating…" : "Generate Queries"}
      </button>
    </form>
  );
}
```

**Notes:**
- `useTransition` gives `isPending` while the Server Action is in flight — no manual loading state needed
- `before` / `after` sent as `undefined` when empty so `buildQueries()` omits the date filter cleanly

---

## Step 8 — Output Component (`/components/QueryOutput.tsx`)

```tsx
"use client";

import { GenerateQueryResult } from "@/app/actions";
import { useState } from "react";

interface Props {
  result: GenerateQueryResult;
}

export default function QueryOutput({ result }: Props) {
  const [copied, setCopied] = useState<number | null>(null);

  if (result.error) {
    return <p style={{ color: "red" }}>Error: {result.error}</p>;
  }

  if (result.queries.length === 0) return null;

  async function copy(query: string, index: number) {
    await navigator.clipboard.writeText(query);
    setCopied(index);
    setTimeout(() => setCopied(null), 2000);
  }

  function openGoogle(query: string) {
    window.open(
      `https://www.google.com/search?q=${encodeURIComponent(query)}`,
      "_blank"
    );
  }

  return (
    <div>
      <h2>Generated Queries</h2>
      {result.queries.map((query, i) => (
        <div key={i}>
          <code>{query}</code>
          <div>
            <button onClick={() => copy(query, i)}>
              {copied === i ? "Copied!" : "Copy"}
            </button>
            <button onClick={() => openGoogle(query)}>
              Search Google ↗
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
```

---

## Step 9 — Main Page (`/app/page.tsx`)

```tsx
"use client";

import { useState } from "react";
import QueryForm from "@/components/QueryForm";
import QueryOutput from "@/components/QueryOutput";
import { GenerateQueryResult } from "@/app/actions";

export default function Home() {
  const [result, setResult] = useState<GenerateQueryResult | null>(null);

  return (
    <main>
      <h1>LinkedIn Boolean Search Generator</h1>
      <p>Generate Google X-ray search strings to find LinkedIn profiles.</p>

      <QueryForm onResult={setResult} />

      {result && <QueryOutput result={result} />}
    </main>
  );
}
```

---

## Cache Strategy

Two cached functions in `/lib/ai.ts`, one per dimension:

```
getLocationVariants(canonicalLocation)  →  cached by location string
getRoleVariants(role)                   →  cached by role string
```

### Cache hit matrix

| Request | Location AI call | Role AI call |
|---|---|---|
| `rn` + Florida (first ever) | fires | fires |
| `rn` + Texas | **cache hit** ✓ | fires |
| `cna` + Florida | fires | **cache hit** ✓ |
| `cna` + Texas | **cache hit** ✓ | **cache hit** ✓ |
| `rn` + Florida again | **cache hit** ✓ | **cache hit** ✓ |

### `before` / `after` are never part of the cache key

Date filters are injected by `buildQueries()` after variant lookup — so `rn + Florida + after:2024` and `rn + Florida + after:2025` both hit the same cached variants.

### Cache persistence

| Scenario | Behavior |
|---|---|
| Same server process, repeated request | Always hits (in-memory) |
| Dev server restart | Hits if `turbopackFileSystemCacheForDev: true` in config |
| Multiple production instances | Each instance has its own cache. For cross-instance sharing, configure a Redis cache backend — swap `callAI()` behind a `GET/SET` layer using the same function signatures; no other code changes needed |

---

## Location Normalization

`normalizeLocation()` runs before `getLocationVariants()`. It resolves any input to a canonical full name, which is used as both the AI input and the `"use cache"` key:

| User types | Cache key + AI input |
|---|---|
| `FL` | Florida |
| `floria` | Florida |
| `florida` | Florida (pass-through) |
| `ny` | New York |
| `new yok` | New York |
| `ca` | California |
| `califonia` | California |
| `tx` | Texas |
| `dc` | Washington DC |
| *(unrecognized)* | passed through as-is |

The location AI call then expands the canonical name into a flat array — full state name + abbreviation + 4–6 major cities — which `buildQueries()` assembles into an OR group. The location OR group is **identical across all 3 generated queries** since it comes from the same cached array.

---

## Role Variant Expansion

The role AI call expands any abbreviation or full title into all known variants:

| Input | Expanded variants (sample) |
|---|---|
| `rn` | "Registered Nurse", "RN", "BSN RN", "BSN,RN", "Charge Nurse", "Staff Nurse", "Travel Nurse", "ICU RN", "ER RN", "NICU RN", "Med-Surg RN", … |
| `lpn` | "Licensed Practical Nurse", "LPN", "LVN", "Licensed Vocational Nurse" |
| `cna` | "Certified Nursing Assistant", "CNA", "PCT", "Patient Care Technician", "PCA", "NA" |
| `cma` | "Certified Medical Assistant", "CMA", "Medical Assistant", "MA" |
| `np` | "Nurse Practitioner", "NP", "APRN", "FNP", "PMHNP" |
| `pa` | "Physician Assistant", "PA-C", "Physician Associate" |
| `swe` / `sde` | "Software Engineer", "SWE", "Full Stack Engineer", "Backend Engineer", "Frontend Engineer" |
| `pm` | "Product Manager", "PM", "Senior Product Manager", "Technical PM" |
| `sw` | "Social Worker", "MSW", "LCSW", "LMSW", "Clinical Social Worker" |
| any other | Model infers plausible full titles, credentials, and specialty sub-titles |

`buildQueries()` chunks the variants into 3 groups (~4–5 per group), each in its own query string.

**Example — input `rn`, location `floria` (typo → normalized to `Florida`):**
```
site:linkedin.com/in/ ("Registered Nurse" OR "RN" OR "BSN RN" OR "BSN,RN") ("Florida" OR "FL" OR "Miami" OR "Orlando" OR "Tampa" OR "Jacksonville") -site:linkedin.com/jobs/ -site:linkedin.com/posts/ -site:linkedin.com/company/
site:linkedin.com/in/ ("Staff Nurse" OR "Charge Nurse" OR "Travel Nurse" OR "Float Nurse") ("Florida" OR "FL" OR "Miami" OR "Orlando" OR "Tampa" OR "Jacksonville") -site:linkedin.com/jobs/ -site:linkedin.com/posts/ -site:linkedin.com/company/
site:linkedin.com/in/ ("ICU RN" OR "ER RN" OR "NICU RN" OR "Med-Surg RN") ("Florida" OR "FL" OR "Miami" OR "Orlando" OR "Tampa" OR "Jacksonville") -site:linkedin.com/jobs/ -site:linkedin.com/posts/ -site:linkedin.com/company/
```

---

## How the Date Filters Work

Appended by `buildQueries()` — never sent to the AI, never part of any cache key:

| Input | Appended to every query |
|---|---|
| `after: 2024-01-01` | `after:2024-01-01` |
| `before: 2025-12-31` | `before:2025-12-31` |
| Both set | `after:2024-01-01 before:2025-12-31` |
| Neither set | nothing appended |

**Example with dates:**
```
site:linkedin.com/in/ ("Registered Nurse" OR "RN" OR "BSN RN" OR "BSN,RN") ("Florida" OR "FL" OR "Miami" OR "Orlando" OR "Tampa" OR "Jacksonville") -site:linkedin.com/jobs/ -site:linkedin.com/posts/ -site:linkedin.com/company/ after:2024-01-01 before:2025-06-01
```

---

## Error Handling Summary

| Scenario | Behavior |
|---|---|
| OpenRouter API key missing | `callAI()` throws → caught in `generateQueries` → returns `error` string |
| Model returns JSON in code fences | Stripped with `.replace()` before `JSON.parse` |
| Model returns invalid JSON | `JSON.parse` throws → caught → returns error message |
| Location AI returns empty array | Returns "Could not generate variants" error |
| Role AI returns empty array | Returns "Could not generate variants" error |
| Rate limit / non-200 from OpenRouter | `callAI()` throws with raw error text |
| Empty role or location | Form `required` attribute blocks submission before action fires |
| Network failure | Caught in `generateQueries` → returns error message |
| Location typo (e.g. `floria`) | `normalizeLocation()` corrects before AI call and cache key |
| Location abbreviation (e.g. `FL`) | `normalizeLocation()` expands to `Florida` |
| Unrecognized location | Passed through as-is; model attempts best-effort expansion |
| Repeated role or location | `"use cache"` returns cached result; no AI call fires |
| `cacheComponents` missing in config | `"use cache"` falls back to per-request (no persistence) — add it to `next.config.ts` |

---

## Model Fallback Order

Edit the `model` field in `/lib/ai.ts` to swap models:

```
1. meta-llama/llama-3-8b-instruct:free   ← default
2. mistralai/mistral-7b-instruct:free
3. google/gemma-2-9b-it:free
4. nousresearch/hermes-3-llama-3.1-8b:free
```

All are free tier on OpenRouter. Temperature `0.2` keeps JSON output structured and consistent.