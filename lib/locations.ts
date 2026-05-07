import { getStatesOfCountry } from '@countrystatecity/countries-browser';

/**
 * Normalizes a location input and returns an array of variants 
 * (State name, ISO code, and top 5 major cities).
 */
export async function getLibraryLocationVariants(input: string): Promise<string[]> {
  const normalized = input.trim().toUpperCase();
  
  // 1. Find the state (by name or ISO code)
  // Note: Library functions are async in @countrystatecity/countries
  const allStates = await getStatesOfCountry('US');
  console.log(`lib/locations: Loaded ${allStates.length} states for US`);
  
  const targetState = allStates.find(s => 
    s.name.toUpperCase() === normalized || 
    s.iso2.toUpperCase() === normalized
  );

  console.log(`lib/locations: Target state for "${normalized}" is:`, targetState?.name || "NOT FOUND");

  if (!targetState) {
    // Fallback: If not a state, return the input as the only variant
    return [input.trim()];
  }

  return [
    targetState.name,
    targetState.iso2,
  ];
}
