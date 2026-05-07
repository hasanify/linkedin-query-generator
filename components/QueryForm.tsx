"use client";

import { useState, useTransition } from "react";
import { generateQueries, GenerateQueryResult } from "@/app/actions";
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
    <form onSubmit={handleSubmit} className="glass p-5 md:p-8 rounded-2xl space-y-4 w-full max-w-2xl mx-auto shadow-2xl">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Job Role</label>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="e.g. Registered Nurse"
            className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-slate-600"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Location</label>
          <StateAutocomplete
            value={location}
            onChange={setLocation}
            placeholder="e.g. Florida"
            required
          />
        </div>
      </div>

      <details className="group">
        <summary className="text-xs font-bold text-primary cursor-pointer hover:opacity-80 list-none inline-flex items-center gap-1 select-none py-1">
          <span className="group-open:rotate-180 transition-transform">▾</span>
          Advanced Date Filters
        </summary>
        
        <div className="grid grid-cols-2 gap-4 mt-3 pt-3 border-t border-white/5">
          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase">After</label>
            <input
              type="date"
              value={after}
              onChange={(e) => setAfter(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-[10px] font-bold text-slate-500 uppercase">Before</label>
            <input
              type="date"
              value={before}
              onChange={(e) => setBefore(e.target.value)}
              className="w-full bg-slate-900/50 border border-slate-700/50 rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 transition-all"
            />
          </div>
        </div>
      </details>

      <button
        type="submit"
        disabled={isPending}
        className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 text-white font-bold py-3 rounded-xl transition-all shadow-lg shadow-primary/20 active:scale-[0.99] text-sm"
      >
        {isPending ? (
          <span className="flex items-center justify-center gap-2">
            <svg className="animate-spin h-4 w-4 text-white" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Processing...
          </span>
        ) : (
          "GENERATE SEARCH QUERIES"
        )}
      </button>
    </form>
  );
}
