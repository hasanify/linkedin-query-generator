"use client";

import { generateQueries, GenerateQueryResult } from "@/app/actions";
import { useState, useTransition } from "react";
import StateAutocomplete from "./StateAutocomplete";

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
    <form
      onSubmit={handleSubmit}
      className="glass p-8 md:p-12 rounded-[2.5rem] space-y-8 w-full max-w-3xl mx-auto shadow-2xl relative"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 relative z-10">
        <div className="space-y-3">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">
            Job Role
          </label>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="e.g. Software Engineer"
            className="w-full bg-slate-950/50 border border-white/5 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 focus:bg-slate-950 transition-all placeholder:text-slate-700 shadow-inner"
            required
          />
        </div>

        <div className="space-y-3">
          <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">
            Target Location
          </label>
          <StateAutocomplete
            value={location}
            onChange={setLocation}
            placeholder="e.g. San Francisco"
            required
          />
        </div>
      </div>

      <div className="relative z-10">
        <details className="group">
          <summary className="text-[10px] font-black text-primary/70 cursor-pointer hover:text-primary list-none inline-flex items-center gap-2 select-none py-2 px-4 rounded-full bg-primary/5 border border-primary/10 transition-all">
            <svg
              className="w-3 h-3 group-open:rotate-180 transition-transform"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={3}
                d="M19 9l-7 7-7-7"
              />
            </svg>
            Advanced Filtering Options
          </summary>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mt-6 p-6 rounded-3xl bg-white/[0.02] border border-white/5 animate-in slide-in-from-top-4 duration-300">
            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">
                Profiles indexed after
              </label>
              <input
                type="date"
                value={after}
                onChange={(e) => setAfter(e.target.value)}
                className="w-full bg-slate-950/50 border border-white/5 rounded-xl px-4 py-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] ml-1">
                Profiles indexed before
              </label>
              <input
                type="date"
                value={before}
                onChange={(e) => setBefore(e.target.value)}
                className="w-full bg-slate-950/50 border border-white/5 rounded-xl px-4 py-3 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
              />
            </div>
          </div>
        </details>
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="w-full relative z-1 bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-black py-5 rounded-2xl transition-all shadow-2xl shadow-primary/30 active:scale-[0.99] text-xs uppercase tracking-[0.3em] overflow-hidden group/btn"
      >
        <span className="relative z-10 flex items-center justify-center gap-3">
          {isPending ? (
            <>
              <svg
                className="animate-spin h-4 w-4 text-white"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Synthesizing Queries...
            </>
          ) : (
            <>
              Generate Search Strings
              <svg
                className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={3}
                  d="M14 5l7 7m0 0l-7 7m7-7H3"
                />
              </svg>
            </>
          )}
        </span>
        <div className="absolute inset-0 bg-gradient-to-r from-primary via-blue-400 to-primary opacity-0 group-hover/btn:opacity-100 transition-opacity duration-500 blur-xl -z-0 scale-150" />
      </button>
    </form>
  );
}
