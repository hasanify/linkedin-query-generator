"use client";

import { getStatesOfCountry } from "@countrystatecity/countries-browser";
import { useEffect, useRef, useState } from "react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
}

interface StateData {
  name: string;
  isoCode: string;
}

export default function StateAutocomplete({
  value,
  onChange,
  placeholder,
  required,
}: Props) {
  const [states, setStates] = useState<StateData[]>([]);
  const [filtered, setFiltered] = useState<StateData[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadStates() {
      try {
        const data = await getStatesOfCountry("US");
        setStates(data.map((s) => ({ name: s.name, isoCode: s.iso2 })));
      } catch (err) {
        console.error("StateAutocomplete: Failed to load states:", err);
      }
    }
    loadStates();
  }, []);

  useEffect(() => {
    if (!value.trim()) {
      setFiltered([]);
      return;
    }
    const query = value.toLowerCase().trim();
    const matches = states
      .filter(
        (s) =>
          s.name.toLowerCase().includes(query) ||
          s.isoCode.toLowerCase().includes(query),
      )
      .slice(0, 8);
    setFiltered(matches);
  }, [value, states]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || filtered.length === 0) return;

    if (e.key === "ArrowDown") {
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === "Enter") {
      if (activeIndex >= 0) {
        e.preventDefault();
        onChange(filtered[activeIndex].name);
        setIsOpen(false);
      }
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative w-full">
      <input
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e.target.value);
          setIsOpen(true);
          setActiveIndex(-1);
        }}
        onFocus={() => setIsOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        required={required}
        autoComplete="off"
        className="w-full bg-slate-950/50 border border-white/5 rounded-2xl px-5 py-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 focus:bg-slate-950 transition-all placeholder:text-slate-700 shadow-inner"
      />

      {isOpen && filtered.length > 0 && (
        <ul className="absolute z-[100] w-full mt-3 py-3 bg-slate-900 border border-white/10 rounded-2xl shadow-[0_20px_50px_rgba(0,0,0,0.5)] max-h-64 overflow-y-auto animate-in fade-in zoom-in-95 duration-200 scrollbar-none overflow-x-hidden">
          {filtered.map((state, index) => (
            <li
              key={state.isoCode}
              onClick={() => {
                onChange(state.name);
                setIsOpen(false);
              }}
              onMouseEnter={() => setActiveIndex(index)}
              className={`px-5 py-3 text-sm cursor-pointer transition-all ${
                index === activeIndex
                  ? "bg-primary/20 text-primary translate-x-1"
                  : "text-slate-400 hover:bg-white/5"
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="font-bold tracking-tight">{state.name}</span>
                {index === activeIndex && (
                  <svg
                    className="w-4 h-4 animate-in slide-in-from-left-2"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2.5}
                      d="M13 7l5 5m0 0l-5 5m5-5H6"
                    />
                  </svg>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
