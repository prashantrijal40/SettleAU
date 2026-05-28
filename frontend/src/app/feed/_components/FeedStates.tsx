"use client";
import { Newspaper, AlertTriangle, RefreshCcw, Sparkles } from 'lucide-react';
import { Skeleton } from '../../../components/ui/Skeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Button } from '../../../components/ui/Button';

export function FeedCardSkeleton() {
    return (
        <div className="bg-white/70 dark:bg-slate-900/60 backdrop-blur-xl rounded-2xl md:rounded-3xl border border-white/40 dark:border-white/5 overflow-hidden">
            <div className="flex items-start gap-3 p-4 md:p-5">
                <Skeleton className="w-11 h-11 shrink-0" rounded="lg" />
                <div className="flex-1 space-y-2.5">
                    <Skeleton className="h-3.5 w-32" />
                    <Skeleton className="h-2.5 w-20" />
                </div>
            </div>
            <div className="px-4 md:px-5 pb-4 space-y-2">
                <Skeleton className="h-3 w-full" />
                <Skeleton className="h-3 w-11/12" />
                <Skeleton className="h-3 w-3/5" />
            </div>
            <div className="flex items-center gap-2 px-4 md:px-5 py-3 border-t border-gray-100 dark:border-slate-800/80">
                <Skeleton className="h-7 w-20" rounded="full" />
                <Skeleton className="h-7 w-16" rounded="full" />
                <div className="ml-auto flex gap-1">
                    <Skeleton className="h-7 w-7" rounded="full" />
                    <Skeleton className="h-7 w-7" rounded="full" />
                </div>
            </div>
        </div>
    );
}

export function FeedSkeletonList({ count = 3 }: { count?: number }) {
    return (
        <div className="space-y-4" role="status" aria-label="Loading feed posts">
            {Array.from({ length: count }).map((_, i) => (
                <FeedCardSkeleton key={i} />
            ))}
        </div>
    );
}

export function FeedEmpty({ onCompose }: { onCompose?: () => void }) {
    return (
        <EmptyState
            icon={<Sparkles className="w-7 h-7" />}
            title="Be the first to start a conversation"
            description="Share a question, a tip, or what you're looking for. The community is here to help."
            action={onCompose ? (
                <Button onClick={onCompose} variant="primary" size="md">
                    Start a post
                </Button>
            ) : undefined}
        />
    );
}

export function FeedFilteredEmpty({ onReset }: { onReset: () => void }) {
    return (
        <EmptyState
            icon={<Newspaper className="w-7 h-7" />}
            title="No posts match your filters"
            description="Try resetting filters or selecting a different category."
            action={(
                <Button variant="secondary" size="md" onClick={onReset}>
                    Reset filters
                </Button>
            )}
        />
    );
}

export function FeedError({ onRetry }: { onRetry: () => void }) {
    return (
        <EmptyState
            icon={<AlertTriangle className="w-7 h-7" />}
            title="We couldn't load the feed"
            description="Please check your connection and try again."
            action={(
                <Button variant="primary" size="md" leftIcon={<RefreshCcw className="w-4 h-4" />} onClick={onRetry}>
                    Retry
                </Button>
            )}
        />
    );
}
