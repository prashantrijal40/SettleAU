"use client";
import { useCallback, useEffect, useState } from 'react';

const STORAGE_KEY = 'settleau:marketplace:recent-searches:v1';
const EVENT = 'settleau:recent-searches:changed';
const MAX = 6;

function readAll(): string[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
    } catch {
        return [];
    }
}

function writeAll(items: string[]) {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX)));
        window.dispatchEvent(new CustomEvent(EVENT));
    } catch {
        // ignore quota
    }
}

export function useRecentSearches() {
    const [items, setItems] = useState<string[]>([]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setItems(readAll());
        const refresh = () => setItems(readAll());
        window.addEventListener(EVENT, refresh);
        window.addEventListener('storage', refresh);
        return () => {
            window.removeEventListener(EVENT, refresh);
            window.removeEventListener('storage', refresh);
        };
    }, []);

    const record = useCallback((term: string) => {
        const t = term.trim();
        if (!t) return;
        const current = readAll();
        const next = [t, ...current.filter(s => s.toLowerCase() !== t.toLowerCase())].slice(0, MAX);
        setItems(next);
        writeAll(next);
    }, []);

    const remove = useCallback((term: string) => {
        const next = readAll().filter(s => s.toLowerCase() !== term.toLowerCase());
        setItems(next);
        writeAll(next);
    }, []);

    const clear = useCallback(() => {
        setItems([]);
        writeAll([]);
    }, []);

    return { items, record, remove, clear };
}
