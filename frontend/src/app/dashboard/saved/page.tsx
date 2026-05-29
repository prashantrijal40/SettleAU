"use client";
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import Link from 'next/link';
import { Bookmark, Layers, Briefcase, Home } from 'lucide-react';
import ListingCard from '../../../components/ListingCard';
import { Skeleton } from '../../../components/ui/Skeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';
import { SectionToolbar, FilterChips } from '../_components/SectionToolbar';
import { matchesText } from '../_components/section-utils';
import type { Listing } from '../../../types';

type TypeFilter = 'all' | 'job' | 'room';

export default function SavedPage() {
    const { data, isLoading } = useSWR<Listing[]>('/api/listings/saved/');
    const saved = useMemo(() => data ?? [], [data]);

    const [search, setSearch] = useState('');
    const [type, setType] = useState<TypeFilter>('all');

    const filtered = useMemo(() => saved.filter(l =>
        (type === 'all' || l.type === type) && matchesText(search, l.title, l.location)
    ), [saved, type, search]);

    const typeOptions = useMemo(() => ([
        { id: 'all' as const, label: 'All', icon: Layers, count: saved.length },
        { id: 'job' as const, label: 'Jobs', icon: Briefcase, count: saved.filter(l => l.type === 'job').length },
        { id: 'room' as const, label: 'Rooms', icon: Home, count: saved.filter(l => l.type === 'room').length },
    ]), [saved]);

    return (
        <div>
            <SectionToolbar
                title="Saved"
                subtitle={isLoading ? 'Loading…' : `${filtered.length} of ${saved.length} saved listing${saved.length === 1 ? '' : 's'}`}
                searchValue={search}
                onSearch={setSearch}
                searchPlaceholder="Search saved listings…"
                filter={<FilterChips value={type} onChange={setType} options={typeOptions} />}
            />

            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className="rounded-3xl border border-gray-100 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900">
                            <Skeleton className="h-52 w-full" rounded="md" />
                            <div className="p-6 space-y-3"><Skeleton className="h-5 w-3/4" /><Skeleton className="h-3 w-1/2" /></div>
                        </div>
                    ))}
                </div>
            ) : filtered.length === 0 ? (
                <EmptyState
                    icon={<Bookmark className="w-7 h-7" />}
                    title={saved.length === 0 ? 'No saved listings' : 'No saved listings match'}
                    description={saved.length === 0 ? 'Bookmark rooms and jobs to revisit them later.' : 'Try a different search or filter.'}
                    action={saved.length === 0
                        ? <Link href="/marketplace" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-black text-white bg-gradient-to-r from-indigo-600 to-violet-600 hover:opacity-95 transition-all shadow-md">Browse marketplace</Link>
                        : <Button variant="secondary" onClick={() => { setSearch(''); setType('all'); }}>Reset</Button>}
                />
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {filtered.map(item => (
                        <ListingCard key={`${item.type}-${item.id}`} listing={item} from="saved" />
                    ))}
                </div>
            )}
        </div>
    );
}
