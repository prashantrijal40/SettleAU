"use client";
import { useCallback, useEffect, useState } from 'react';
import type { AnyMarketplaceListing, MarketplaceCategory } from '../../../types';

const STORAGE_KEY = 'settleau:marketplace:recent:v1';
const EVENT = 'settleau:recent:changed';
const MAX_ITEMS = 12;

export interface RecentItem {
    id: string | number;
    slug?: string | null;
    category: MarketplaceCategory;
    title: string;
    cover_image?: string | null;
    location?: string;
    price?: number | null;
    viewedAt: string;
}

function readAll(): RecentItem[] {
    if (typeof window === 'undefined') return [];
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed.slice(0, MAX_ITEMS) : [];
    } catch {
        return [];
    }
}

function writeAll(items: RecentItem[]) {
    if (typeof window === 'undefined') return;
    try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, MAX_ITEMS)));
        window.dispatchEvent(new CustomEvent(EVENT));
    } catch {
        // ignore
    }
}

export function useRecentlyViewed() {
    const [items, setItems] = useState<RecentItem[]>([]);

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

    const record = useCallback((listing: AnyMarketplaceListing) => {
        if (!listing.category) return;
        const next: RecentItem = {
            id: listing.id,
            slug: listing.slug ?? null,
            category: listing.category,
            title: listing.title,
            cover_image: listing.cover_image ?? null,
            location: listing.location,
            price: (listing as { price?: number | null }).price ?? null,
            viewedAt: new Date().toISOString(),
        };
        const current = readAll();
        const filtered = current.filter(it => !(it.category === next.category && String(it.id) === String(next.id)));
        const updated = [next, ...filtered].slice(0, MAX_ITEMS);
        writeAll(updated);
    }, []);

    const clear = useCallback(() => {
        writeAll([]);
    }, []);

    return { items, record, clear };
}
