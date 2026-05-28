"use client";
import { useCallback, useEffect, useState } from 'react';
import type { MarketplaceCategory } from '../../../types';

const STORAGE_KEY = 'settleau:marketplace:bookmarks:v1';
const EVENT = 'settleau:bookmarks:changed';

export interface BookmarkKey {
    category: MarketplaceCategory;
    id: string | number;
}

function keyOf(b: BookmarkKey): string {
    return `${b.category}:${b.id}`;
}

function readAll(): Set<string> {
    if (typeof window === 'undefined') return new Set();
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return new Set();
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return new Set(parsed);
        return new Set();
    } catch {
        return new Set();
    }
}

function writeAll(set: Set<string>) {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
        window.dispatchEvent(new CustomEvent(EVENT));
    } catch {
        // ignore quota errors
    }
}

export function useBookmarks() {
    const [keys, setKeys] = useState<Set<string>>(() => new Set());

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setKeys(readAll());
        const refresh = () => setKeys(readAll());
        window.addEventListener(EVENT, refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener(EVENT, refresh);
            window.removeEventListener('storage', refresh);
        };
    }, []);

    const isBookmarked = useCallback((b: BookmarkKey) => keys.has(keyOf(b)), [keys]);

    const toggle = useCallback((b: BookmarkKey) => {
        const k = keyOf(b);
        const next = new Set(keys);
        if (next.has(k)) next.delete(k);
        else next.add(k);
        setKeys(next);
        writeAll(next);
        return next.has(k);
    }, [keys]);

    const remove = useCallback((b: BookmarkKey) => {
        const k = keyOf(b);
        if (!keys.has(k)) return;
        const next = new Set(keys);
        next.delete(k);
        setKeys(next);
        writeAll(next);
    }, [keys]);

    return { keys, isBookmarked, toggle, remove, count: keys.size };
}
