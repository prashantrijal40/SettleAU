import { FeedSkeletonList } from './_components/FeedStates';

export default function FeedLoading() {
    return (
        <div className="min-h-screen bg-gray-50 dark:bg-slate-950 py-6 md:py-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="hidden lg:block lg:col-span-3" />
                    <div className="col-span-1 lg:col-span-6">
                        <FeedSkeletonList count={3} />
                    </div>
                    <div className="hidden lg:block lg:col-span-3" />
                </div>
            </div>
        </div>
    );
}
