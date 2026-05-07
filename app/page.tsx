"use client";

import { GenerateQueryResult } from "@/app/actions";
import QueryForm from "@/components/QueryForm";
import QueryOutput from "@/components/QueryOutput";
import { useState } from "react";

export default function Home() {
  const [result, setResult] = useState<GenerateQueryResult | null>(null);

  return (
    <main className="min-h-screen w-full relative flex flex-col bg-background text-white selection:bg-primary/30">
      {/* Background ambient light */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-[-10%] -left-[10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full" />
        <div className="absolute bottom-[10%] -right-[10%] w-[30%] h-[30%] bg-accent/10 blur-[120px] rounded-full" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-slate-900/20 blur-[120px] rounded-full" />
      </div>

      <div className={`relative z-10 flex flex-col w-full max-w-5xl mx-auto px-4 py-12 md:py-20 ${!result ? 'min-h-screen justify-center' : ''}`}>
        <header className="flex-none text-center space-y-4 mb-12 animate-in fade-in slide-in-from-top-6 duration-700">
          <div className="inline-block px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[10px] font-bold uppercase tracking-widest mb-4">
            Powerful Boolean Search
          </div>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight leading-tight">
            LinkedIn <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">X-Ray</span>
          </h1>
          <p className="text-sm md:text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Generate sophisticated boolean queries to find the exact talent you need, indexed directly from LinkedIn.
          </p>
        </header>

        <section className="flex-none w-full animate-in fade-in zoom-in-95 duration-500 delay-200">
          <QueryForm onResult={setResult} />
        </section>

        {result && (
          <section id="results" className="flex-none w-full mt-16 scroll-mt-12">
            <QueryOutput result={result} />
          </section>
        )}

      </div>
    </main>
  );
}
