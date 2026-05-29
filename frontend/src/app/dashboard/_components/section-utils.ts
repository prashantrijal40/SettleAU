// Shared helpers used across dashboard section pages (extracted from the old profile monolith).

export const matchesText = (q: string, ...fields: (string | undefined | null)[]) => {
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return fields.some(f => typeof f === 'string' && f.toLowerCase().includes(needle));
};

export const statusEq = (filter: string, status: string) => {
    if (filter === 'all') return true;
    return (status || '').toLowerCase() === filter;
};

export const statusBadgeClass = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'approved' || s === 'accepted')
        return 'bg-emerald-100 text-emerald-700 border border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30';
    if (s === 'rejected' || s === 'declined')
        return 'bg-rose-100 text-rose-700 border border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30';
    return 'bg-amber-100 text-amber-700 border border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30';
};

export const slugify = (text: string) =>
    (text || '').toLowerCase().replace(/[^\w\s-]/g, '').replace(/[-\s]+/g, '-').trim();

export const formatDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    const d = new Date(dateString);
    return isNaN(d.getTime()) ? 'N/A' : d.toLocaleDateString();
};

export const timeAgo = (iso?: string) => {
    if (!iso) return '';
    const t = new Date(iso).getTime();
    if (isNaN(t)) return '';
    const diff = Math.max(0, Date.now() - t);
    const min = Math.floor(diff / 60000);
    if (min < 1) return 'now';
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h`;
    const day = Math.floor(hr / 24);
    if (day < 7) return `${day}d`;
    return new Date(iso).toLocaleDateString();
};

/** Build the chat-room href for an application's listing (seeker → owner room). */
export const buildChatHref = (
    kind: 'job' | 'room',
    listingSlug: string | undefined,
    listingId: string | number | undefined,
    title: string,
    userId: number,
) => {
    const slugOrId = listingSlug || listingId;
    const tech = `${kind}_${slugOrId}_user_${userId}`;
    const from = kind === 'job' ? 'applications' : 'room-applications';
    return `/chat/${slugify(title || kind)}--${tech}?from=${from}`;
};
