"use client";
import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface Props {
    images: string[];
}

export function ImageCarousel({ images }: Props) {
    const [i, setI] = useState(0);
    if (!images || images.length === 0) return null;

    if (images.length === 1) {
        return (
            <div className="group relative w-full bg-gray-100 dark:bg-slate-950 rounded-2xl overflow-hidden border border-gray-100 dark:border-slate-800/60">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                    src={images[0]}
                    alt="Post attachment"
                    className="w-full max-h-[500px] object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                />
            </div>
        );
    }

    const prev = (e: React.MouseEvent) => { e.stopPropagation(); setI(p => (p === 0 ? images.length - 1 : p - 1)); };
    const next = (e: React.MouseEvent) => { e.stopPropagation(); setI(p => (p === images.length - 1 ? 0 : p + 1)); };

    return (
        <div className="group relative w-full bg-gray-100 dark:bg-slate-950 rounded-2xl overflow-hidden border border-gray-100 dark:border-slate-800/60">
            <div className="relative w-full max-h-[500px] aspect-[4/3] overflow-hidden">
                <div
                    className="flex w-full h-full transition-transform duration-500 ease-in-out"
                    style={{ transform: `translateX(-${i * 100}%)` }}
                >
                    {images.map((img, idx) => (
                        <div key={idx} className="min-w-full h-full shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={img} alt={`Post image ${idx + 1}`} className="w-full h-full object-cover" />
                        </div>
                    ))}
                </div>
            </div>
            <button
                type="button"
                onClick={prev}
                aria-label="Previous image"
                className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 dark:bg-slate-900/85 text-gray-800 dark:text-slate-100 shadow-md transition-opacity opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
                <ChevronLeft className="w-4 h-4" />
            </button>
            <button
                type="button"
                onClick={next}
                aria-label="Next image"
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-white/85 dark:bg-slate-900/85 text-gray-800 dark:text-slate-100 shadow-md transition-opacity opacity-0 group-hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
                <ChevronRight className="w-4 h-4" />
            </button>
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                {images.map((_, idx) => (
                    <button
                        key={idx}
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setI(idx); }}
                        aria-label={`Go to image ${idx + 1}`}
                        className={`h-1.5 rounded-full transition-all ${
                            idx === i ? 'w-5 bg-indigo-500' : 'w-1.5 bg-white/70 dark:bg-slate-700/70 hover:bg-white'
                        }`}
                    />
                ))}
            </div>
        </div>
    );
}
