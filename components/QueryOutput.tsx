"use client";

import { GenerateQueryResult } from "@/app/actions";
import { useState } from "react";

interface Props {
  result: GenerateQueryResult;
}

export default function QueryOutput({ result }: Props) {
  const [copied, setCopied] = useState<number | null>(null);

  if (result.error) {
    return (
      <div className="max-w-2xl mx-auto mt-8 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-center animate-in fade-in slide-in-from-top-4">
        <strong>Error:</strong> {result.error}
      </div>
    );
  }

  if (!result.queries || result.queries.length === 0) return null;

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
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-8 duration-700">
      <div className="text-center space-y-2">
        <h2 className="text-2xl md:text-3xl font-black text-slate-100 tracking-tight">Search Strings</h2>
        <p className="text-xs md:text-sm text-slate-500 font-medium uppercase tracking-[0.2em]">Optimized for Maximum Search Coverage</p>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {result.queries.map((query, i) => (
          <div key={i} className="glass glass-hover p-6 md:p-8 rounded-[2rem] space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center text-primary text-xs font-bold border border-primary/20">
                  {i + 1}
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Query Variant</span>
              </div>
            </div>

            <div className="relative group">
              <pre className="bg-slate-950/80 p-5 md:p-6 rounded-2xl text-xs md:text-sm font-mono text-slate-300 whitespace-pre-wrap break-all leading-relaxed border border-white/5 shadow-inner">
                {query}
              </pre>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <button
                onClick={() => copy(query, i)}
                className={`flex-1 px-8 py-4 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-3 active:scale-[0.98] ${
                  copied === i
                    ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                    : "bg-white text-slate-900 hover:bg-slate-100 shadow-xl"
                }`}
              >
                {copied === i ? (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                    Copied to Clipboard
                  </>
                ) : (
                  <>
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3" />
                    </svg>
                    Copy Search String
                  </>
                )}
              </button>

              <button
                onClick={() => openGoogle(query)}
                className="flex-1 px-8 py-4 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 rounded-xl text-sm font-bold transition-all flex items-center justify-center gap-3 active:scale-[0.98]"
              >
                Launch Google Search
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
