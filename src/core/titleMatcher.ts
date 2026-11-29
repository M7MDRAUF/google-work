export interface TitleConfigEntry {
  id: string;
  attachment: string;
  sha256: string;
  line: number;
  section: string;
  raw_title: string;
  base_title: string;
  normalized_title: string;
  variants: string[];
  abbreviations: string[];
  confidence: string;
  ambiguity: string;
  disposition: string;
  reason: string;
}

export interface TitleMatchResult {
  matched: boolean;
  rawTitle: string;
  normalizedTitle: string;
  matchedTitleIds: string[];
  matchedVariants: string[];
  excludedBy: string | null;
}

const DEFAULT_EXCLUSIONS = [
  'senior',
  'sr',
  'staff',
  'principal',
  'lead',
  'ii',
  'iii',
  'iv',
  'manager',
  'director',
  'vp',
];

/**
 * Normalizes punctuation, en-dashes, hyphens, slashes, and spacing for matching
 * ONLY — never mutating or replacing the preserved raw title.
 */
export function normalizeTitleText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[\u2012\u2013\u2014\u2015]/g, '-')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/\bfull[\s-]*stack\b/g, 'fullstack')
    .replace(/\bfront[\s-]*end\b/g, 'frontend')
    .replace(/\bback[\s-]*end\b/g, 'backend')
    .replace(/\bentry[\s-]+level\b/g, 'entry level')
    .replace(/\bjr\.?\b/g, 'junior')
    .replace(/\bswe\b/g, 'software engineer')
    .replace(/\bsde\b/g, 'software development engineer')
    .replace(/\bnew\s+graduate\b/g, 'new grad')
    .replace(/[^a-z0-9+/ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Checks whether a job title contains senior/lead/higher-level exclusion terms
 * without falsely rejecting entry-level "I", "1", "Level 1", or "Level I".
 */
export function findSeniorExclusion(rawTitle: string, extraExclusions: string[] = []): string | null {
  const cleaned = rawTitle
    .toLowerCase()
    .replace(/[\u2012\u2013\u2014\u2015]/g, '-')
    .replace(/[^a-z0-9 ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // "Member of Technical Staff" (MTS 1 / Associate MTS) is an explicit entry-level title family,
  // not a "Staff Software Engineer" seniority modifier.
  const withoutMtsPhrase = cleaned.replace(/\bmember\s+of\s+technical\s+staff\b/g, 'mts_role');
  const words = withoutMtsPhrase.split(' ');
  const wordSet = new Set(words);
  const terms = new Set([...DEFAULT_EXCLUSIONS, ...extraExclusions.map((t) => t.toLowerCase())]);

  for (const term of terms) {
    if (wordSet.has(term)) {
      return term;
    }
  }
  // Check attached level suffixes like "sde2", "sde-2", "swe2", "l4", "l5"
  if (/\b(?:sde|swe|engineer|developer)\s*[- ]?(?:2|3|4|5|ii|iii|iv)\b/i.test(cleaned)) {
    return 'higher_level_suffix';
  }
  if (/\bl(?:2|3|4|5|6)\b/i.test(cleaned)) {
    return 'higher_l_level';
  }
  return null;
}

export function compileTitleMatcher(entries: TitleConfigEntry[], exclusionTerms: string[] = []) {
  // Build normalized lookup phrases -> list of { titleId, rawVariant }
  const variantMap = new Map<string, { titleId: string; rawVariant: string }[]>();

  const registerVariant = (titleId: string, variant: string) => {
    const norm = normalizeTitleText(variant);
    if (!norm) return;
    const list = variantMap.get(norm) ?? [];
    list.push({ titleId, rawVariant: variant });
    variantMap.set(norm, list);

    // Also register level variants without hyphens/punctuation (e.g., "sde-1" -> "sde 1" and "sde i")
    const levelRomanToNum = norm.replace(/\bi\b/g, '1');
    if (levelRomanToNum !== norm) {
      const l2 = variantMap.get(levelRomanToNum) ?? [];
      l2.push({ titleId, rawVariant: variant });
      variantMap.set(levelRomanToNum, l2);
    }
    const levelNumToRoman = norm.replace(/\b1\b/g, 'i');
    if (levelNumToRoman !== norm) {
      const l3 = variantMap.get(levelNumToRoman) ?? [];
      l3.push({ titleId, rawVariant: variant });
      variantMap.set(levelNumToRoman, l3);
    }
  };

  for (const entry of entries) {
    registerVariant(entry.id, entry.base_title);
    for (const v of entry.variants) {
      registerVariant(entry.id, v);
    }
  }

  const allPatterns = [...variantMap.entries()].sort((a, b) => b[0].length - a[0].length);

  return function matchJobTitle(rawTitle: string): TitleMatchResult {
    const normalizedTitle = normalizeTitleText(rawTitle);
    const excludedBy = findSeniorExclusion(rawTitle, exclusionTerms);
    if (excludedBy) {
      return {
        matched: false,
        rawTitle,
        normalizedTitle,
        matchedTitleIds: [],
        matchedVariants: [],
        excludedBy,
      };
    }

    const matchedIds = new Set<string>();
    const matchedVariants = new Set<string>();

    // Normalize both Roman I -> 1 and 1 -> I on candidate for level parity
    const candidateForms = new Set([
      normalizedTitle,
      normalizedTitle.replace(/\bi\b/g, '1'),
      normalizedTitle.replace(/\blevel\s+1\b/g, '1'),
      normalizedTitle.replace(/\bl1\b/g, '1'),
    ]);

    for (const [patternNorm, refs] of allPatterns) {
      for (const cand of candidateForms) {
        // Exact equality or whole-phrase containment bounded by spaces
        if (
          cand === patternNorm ||
          ` ${cand} `.includes(` ${patternNorm} `)
        ) {
          for (const ref of refs) {
            matchedIds.add(ref.titleId);
            matchedVariants.add(ref.rawVariant);
          }
          break;
        }
      }
    }

    return {
      matched: matchedIds.size > 0,
      rawTitle,
      normalizedTitle,
      matchedTitleIds: [...matchedIds],
      matchedVariants: [...matchedVariants],
      excludedBy: null,
    };
  };
}
