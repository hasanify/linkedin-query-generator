const STATE_MAP: Record<string, string> = {
  // Abbreviations → full name
  al: "Alabama", ak: "Alaska", az: "Arizona", ar: "Arkansas",
  ca: "California", co: "Colorado", ct: "Connecticut", de: "Delaware",
  fl: "Florida", ga: "Georgia", hi: "Hawaii", id: "Idaho",
  il: "Illinois", in: "Indiana", ia: "Iowa", ks: "Kansas",
  ky: "Kentucky", la: "Louisiana", me: "Maine", md: "Maryland",
  ma: "Massachusetts", mi: "Michigan", mn: "Minnesota", ms: "Mississippi",
  mo: "Missouri", mt: "Montana", ne: "Nebraska", nv: "Nevada",
  nh: "New Hampshire", nj: "New Jersey", nm: "New Mexico", ny: "New York",
  nc: "North Carolina", nd: "North Dakota", oh: "Ohio", ok: "Oklahoma",
  or: "Oregon", pa: "Pennsylvania", ri: "Rhode Island", sc: "South Carolina",
  sd: "South Dakota", tn: "Tennessee", tx: "Texas", ut: "Utah",
  vt: "Vermont", va: "Virginia", wa: "Washington", wv: "West Virginia",
  wi: "Wisconsin", wy: "Wyoming", dc: "Washington DC",
  // Common typos
  floria: "Florida", flordia: "Florida",
  califonia: "California", califronia: "California",
  texax: "Texas", georgea: "Georgia",
  illionis: "Illinois", michagan: "Michigan",
  pensylvania: "Pennsylvania",
  "new yok": "New York", "new yourk": "New York",
  "new jersy": "New Jersey",
  "north carilona": "North Carolina",
  "south carilona": "South Carolina",
};

/**
 * Normalizes location input by correcting typos and expanding abbreviations
 * to canonical full names (US states).
 */
export function normalizeLocation(raw: string): string {
  const key = raw.trim().toLowerCase();
  return STATE_MAP[key] ?? raw.trim();
}
