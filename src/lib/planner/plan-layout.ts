// the longest prerequisite chain inside the plan; it sets the fewest terms possible
export function longestChain(codes: string[], prereqMap: Record<string, string[]>): string[] {
  const planned = new Set(codes);
  const best = new Map<string, string[]>();
  const visiting = new Set<string>();

  const chainEndingAt = (code: string): string[] => {
    const cached = best.get(code);
    if (cached) return cached;
    // a cycle cannot be part of a valid chain
    if (visiting.has(code)) return [code];
    visiting.add(code);

    let longest: string[] = [];
    for (const prerequisite of prereqMap[code] ?? []) {
      if (!planned.has(prerequisite)) continue;
      const chain = chainEndingAt(prerequisite);
      if (chain.length > longest.length) longest = chain;
    }
    visiting.delete(code);

    const chain = [...longest, code];
    best.set(code, chain);
    return chain;
  };

  let result: string[] = [];
  for (const code of [...codes].sort()) {
    const chain = chainEndingAt(code);
    if (chain.length > result.length) result = chain;
  }
  // a single course is not a chain worth showing
  return result.length > 1 ? result : [];
}
