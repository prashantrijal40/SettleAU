import useSWR from 'swr';
import { useMemo } from 'react';

const EMPTY_ARRAY: any[] = [];

/**
 * Deduplicates chat rooms by room_name, keeping the most recent entry.
 */
const dedupChats = (rows: any[]): any[] => {
    const seen = new Map<string, any>();
    for (const c of rows) {
        if (!c?.room_name) continue;
        const existing = seen.get(c.room_name);
        const newer = !existing || new Date(c.last_message_time || 0).getTime() > new Date(existing.last_message_time || 0).getTime();
        if (newer) seen.set(c.room_name, c);
    }
    return Array.from(seen.values());
};

/**
 * Hook for the user's chat/message list.
 * Includes built-in deduplication logic.
 * Call `mutateChats()` after marking messages read to refresh.
 */
export function useChats() {
    const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null;
    const { data, error, isLoading, mutate } = useSWR(
        token ? '/api/chat/my-chats/' : null,
        {
            revalidateOnFocus: true,
            dedupingInterval: 3000,
            refreshInterval: 5000,
        }
    );

    const chats = useMemo(() => {
        return data ? dedupChats(Array.isArray(data) ? data : []) : EMPTY_ARRAY;
    }, [data]);

    // Number of unread *conversations* (a chat with any unread messages counts once),
    // not the raw message total — drives the nav + app-icon badges.
    const totalUnread = useMemo(
        () => chats.reduce((count, c) => count + ((Number(c?.unread_count) || 0) > 0 ? 1 : 0), 0),
        [chats],
    );

    return {
        chats,
        totalUnread,
        chatsError: error,
        chatsLoading: isLoading,
        mutateChats: mutate,
    };
}
