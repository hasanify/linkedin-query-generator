const EXCLUDES = "-site:linkedin.com/jobs/ -site:linkedin.com/posts/ -site:linkedin.com/company/";

/**
 * Wraps variants in quotes and joins them with OR.
 */
function toOrGroup(variants: string[]): string {
  return variants.map(v => `"${v}"`).join(" OR ");
}

/**
 * Deterministically constructs 3 LinkedIn boolean queries.
 * Chunks role variants to avoid Google query length limits.
 */
export function buildQueries(
  roleVariants: string[],
  locationVariants: string[],
  before?: string,
  after?: string,
): string[] {
  const dateFilter = [
    after ? `after:${after}` : "",
    before ? `before:${before}` : "",
  ].filter(Boolean).join(" ");

  // Location group is identical across all queries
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
