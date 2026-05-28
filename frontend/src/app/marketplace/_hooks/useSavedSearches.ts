"use client";
import { useCallback, useEffect, useState } from 'react';
import type { MarketplaceCategory, MarketplaceSort } from '../../../types';

const STORAGE_KEY = 'settleau:marketplace:saved-searches:v1';
const EVENT = 'settleau:saved-searches:changed';
const MAX_ITEMS = 10;

export interface SavedSearch {
    id: string;
    name: string;
    category: MarketplaceCategory | null;
    query: string;
    location: string;
    subcategory: string;
    priceMin: string;
    priceMax: string;
    sort: MarketplaceSort;
    quickFilters: string[];
    createdAt: string;
}

export interface SavedSearchInput {
    category: MarketplaceCategory | null;
    query: string;
    location: string;
    subcategory: string;
    priceMin: string;
    priceMax: string;
    sort: MarketplaceSort;
    quickFilters: string[];
}

function readAll(): SavedSearch[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

function writeAll(items: SavedSearch[]) {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
        window.dispatchEvent(new CustomEvent(EVENT));
    } catch {
        // ignore
    }
}

function buildName(s: SavedSearchInput): string {
    const parts: string[] = [];
    if (s.category) parts.push(s.category);
    if (s.query) parts.push(`"${s.query}"`);
    if (s.location) parts.push(`in ${s.location}`);
    if (s.priceMin || s.priceMax) parts.push(`$${s.priceMin || '0'}–$${s.priceMax || '∞'}`);
    if (s.quickFilters.length) parts.push(s.quickFilters.join(' · '));
    return parts.join(' · ') || 'All listings';
}

export function useSavedSearches() {
    const [items, setItems] = useState<SavedSearch[]>([]);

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

    const save = useCallback((input: SavedSearchInput, customName?: string) => {
        const entry: SavedSearch = {
            ...input,
            id: `s-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: customName?.trim() || buildName(input),
            createdAt: new Date().toISOString(),
        };
        const current = readAll();
        const next = [entry, ...current].slice(0, MAX_ITEMS);
        writeAll(next);
        return entry;
    }, []);

    const remove = useCallback((id: string) => {
        const next = readAll().filter(s => s.id !== id);
        writeAll(next);
    }, []);

    return { items, save, remove, buildName };
}
