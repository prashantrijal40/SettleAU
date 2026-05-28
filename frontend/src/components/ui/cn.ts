export type ClassValue = string | undefined | null | false | 0 | { [key: string]: boolean | undefined | null };

export function cn(...args: ClassValue[]): string {
    const out: string[] = [];
    for (const a of args) {
        if (!a) continue;
        if (typeof a === 'string') {
            out.push(a);
        } else if (typeof a === 'object') {
            for (const [k, v] of Object.entries(a)) {
                if (v) out.push(k);
            }
        }
    }
    return out.join(' ');
}
