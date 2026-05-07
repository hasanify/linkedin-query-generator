"use client";

import { useState, useEffect, useRef } from "react";
import { getStatesOfCountry } from '@countrystatecity/countries';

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

export default function StateAutocomplete({ value, onChange, placeholder, required }: Props) {
  const [states, setStates] = useState<StateData[]>([]);
  const [filtered, setFiltered] = useState<StateData[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function loadStates() {
      try {
        const data = await getStatesOfCountry('US');
        setStates(data.map(s => ({ name: s.name, isoCode: s.iso2 })));
      } catch (err) {
        console.error("Failed to load states:", err);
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
    // Match against name OR isoCode, but we only show the name per user request
    const matches = states.filter(s => 
      s.name.toLowerCase().includes(query) || 
      s.isoCode.toLowerCase().includes(query)
    ).slice(0, 8);
    setFiltered(matches);
  }, [value, states]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen || filtered.length === 0) return;

    if (e.key === "ArrowDown") {
      setActiveIndex(prev => (prev + 1) % filtered.length);
    } else if (e.key === "ArrowUp") {
      setActiveIndex(prev => (prev - 1 + filtered.length) % filtered.length);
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
        className="w-full bg-slate-900/50 border border-slate-700/50 rounded-xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary transition-all placeholder:text-slate-600"
      />

      {isOpen && filtered.length > 0 && (
        <ul className="absolute z-50 w-full mt-2 py-2 glass border border-white/10 rounded-xl shadow-2xl max-h-60 overflow-y-auto animate-in fade-in slide-in-from-top-2 duration-200">
          {filtered.map((state, index) => (
            <li
              key={state.isoCode}
              onClick={() => {
                onChange(state.name);
                setIsOpen(false);
              }}
              onMouseEnter={() => setActiveIndex(index)}
              className={`px-4 py-2 text-sm cursor-pointer transition-colors ${
                index === activeIndex ? "bg-primary text-white" : "text-slate-300 hover:bg-white/5"
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="font-medium">{state.name}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
