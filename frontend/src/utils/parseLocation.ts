/**
 * Parse an Australian location string into structured { suburb, state } parts.
 *
 * Handles common formats encountered in SettleAU listing data:
 *   "Darwin City, NT"            → { suburb: "Darwin City", state: "NT" }
 *   "Surry Hills, NSW 2010"      → { suburb: "Surry Hills", state: "NSW" }
 *   "Adelaide SA 5000, Australia" → { suburb: "Adelaide",    state: "SA" }
 *   "Melbourne"                   → { suburb: "Melbourne",   state: null }
 */

const AU_STATES = new Set([
    'NSW', 'VIC', 'QLD', 'WA', 'SA', 'TAS', 'ACT', 'NT',
]);

/** Full state/territory names for display when only the code is available. */
export const AU_STATE_NAMES: Record<string, string> = {
    NSW: 'New South Wales',
    VIC: 'Victoria',
    QLD: 'Queensland',
    WA:  'Western Australia',
    SA:  'South Australia',
    TAS: 'Tasmania',
    ACT: 'Australian Capital Territory',
    NT:  'Northern Territory',
};

export interface ParsedLocation {
    /** Suburb / city name, e.g. "Darwin City". null when unparseable. */
    suburb: string | null;
    /** Two- or three-letter AU state code, e.g. "NT". null when not found. */
    state: string | null;
}

/**
 * Best-effort extraction of suburb and state from a free-text location string.
 *
 * Strategy:
 * 1. Strip trailing ", Australia" / "Australia" suffix.
 * 2. Strip 4-digit AU postcodes.
 * 3. Look for a known state code as a standalone word.
 * 4. Everything remaining (before the state) becomes the suburb.
 */
export function parseLocation(raw: string | null | undefined): ParsedLocation {
    if (!raw || !raw.trim()) return { suburb: null, state: null };

    let s = raw.trim();

    // Strip trailing "Australia" (with optional comma/space before it)
    s = s.replace(/,?\s*Australia\s*$/i, '').trim();

    // Strip 4-digit postcode (e.g. " 2010", " 0800")
    s = s.replace(/\b\d{4}\b/g, '').trim();

    // Find a state code — look for a standalone known code (word boundary match)
    let detectedState: string | null = null;
    for (const code of AU_STATES) {
        // Match the code as a whole word (case-insensitive)
        const re = new RegExp(`\\b${code}\\b`, 'i');
        if (re.test(s)) {
            detectedState = code;
            // Remove it from the string so the remainder is the suburb
            s = s.replace(re, '').trim();
            break;
        }
    }

    // Clean up leftover separators: trailing/leading commas, double spaces
    s = s.replace(/^[,\s]+|[,\s]+$/g, '').replace(/\s{2,}/g, ' ').trim();

    const suburb = s || null;

    return { suburb, state: detectedState };
}
