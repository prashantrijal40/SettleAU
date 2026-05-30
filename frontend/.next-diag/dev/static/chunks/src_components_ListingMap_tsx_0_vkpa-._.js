(globalThis["TURBOPACK"] || (globalThis["TURBOPACK"] = [])).push([typeof document === "object" ? document.currentScript : undefined,
"[project]/src/components/ListingMap.tsx [app-client] (ecmascript)", ((__turbopack_context__) => {
"use strict";

__turbopack_context__.s([
    "default",
    ()=>ListingMap
]);
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$build$2f$polyfills$2f$process$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = /*#__PURE__*/ __turbopack_context__.i("[project]/node_modules/next/dist/build/polyfills/process.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/jsx-dev-runtime.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/compiled/react/index.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$shared$2f$lib$2f$app$2d$dynamic$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/shared/lib/app-dynamic.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/next/dist/client/app-dir/link.js [app-client] (ecmascript)");
var __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__ = __turbopack_context__.i("[project]/node_modules/leaflet/dist/leaflet-src.js [app-client] (ecmascript)");
;
;
;
;
;
var _s = __turbopack_context__.k.signature(), _s1 = __turbopack_context__.k.signature();
"use client";
;
;
;
;
const MapContainer = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$shared$2f$lib$2f$app$2d$dynamic$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"])(()=>__turbopack_context__.A("[project]/node_modules/react-leaflet/lib/index.js [app-client] (ecmascript, next/dynamic entry, async loader)").then((mod)=>mod.MapContainer), {
    loadableGenerated: {
        modules: [
            "[project]/node_modules/react-leaflet/lib/index.js [app-client] (ecmascript, next/dynamic entry)"
        ]
    },
    ssr: false
});
_c = MapContainer;
const TileLayer = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$shared$2f$lib$2f$app$2d$dynamic$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"])(()=>__turbopack_context__.A("[project]/node_modules/react-leaflet/lib/index.js [app-client] (ecmascript, next/dynamic entry, async loader)").then((mod)=>mod.TileLayer), {
    loadableGenerated: {
        modules: [
            "[project]/node_modules/react-leaflet/lib/index.js [app-client] (ecmascript, next/dynamic entry)"
        ]
    },
    ssr: false
});
_c1 = TileLayer;
const Marker = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$shared$2f$lib$2f$app$2d$dynamic$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"])(()=>__turbopack_context__.A("[project]/node_modules/react-leaflet/lib/index.js [app-client] (ecmascript, next/dynamic entry, async loader)").then((mod)=>mod.Marker), {
    loadableGenerated: {
        modules: [
            "[project]/node_modules/react-leaflet/lib/index.js [app-client] (ecmascript, next/dynamic entry)"
        ]
    },
    ssr: false
});
_c2 = Marker;
const Popup = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$shared$2f$lib$2f$app$2d$dynamic$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"])(()=>__turbopack_context__.A("[project]/node_modules/react-leaflet/lib/index.js [app-client] (ecmascript, next/dynamic entry, async loader)").then((mod)=>mod.Popup), {
    loadableGenerated: {
        modules: [
            "[project]/node_modules/react-leaflet/lib/index.js [app-client] (ecmascript, next/dynamic entry)"
        ]
    },
    ssr: false
});
_c3 = Popup;
;
// A lightweight, compact card designed specifically for map popups to prevent vertical cutoff
function MapPopupCard({ listings }) {
    _s();
    const [index, setIndex] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])(0);
    const listing = listings[index];
    const total = listings.length;
    const isJob = listing.type === 'job';
    const slugOrId = listing.slug || listing.id;
    const detailLink = `/listing/${isJob ? 'job' : 'room'}/${slugOrId}`;
    const placeholderImg = isJob ? '/placeholder-job-v2.png' : '/placeholder-room-v2.png';
    const getFullUrl = (url)=>{
        if (!url) return '';
        if (url.startsWith('http')) return url;
        const baseUrl = ("TURBOPACK compile-time value", "http://localhost:8000") || '';
        return `${baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl}${url.startsWith('/') ? url : `/${url}`}`;
    };
    const imgSrc = listing.cover_image ? getFullUrl(listing.cover_image) : placeholderImg;
    const handleNext = (e)=>{
        e.preventDefault();
        e.stopPropagation();
        setIndex((prev)=>(prev + 1) % total);
    };
    const handlePrev = (e)=>{
        e.preventDefault();
        e.stopPropagation();
        setIndex((prev)=>(prev - 1 + total) % total);
    };
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "w-64 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-xl border border-gray-100 dark:border-slate-800/80 flex flex-col pointer-events-auto",
        children: [
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "h-28 w-full relative bg-gray-100 dark:bg-slate-800 shrink-0",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("img", {
                        src: imgSrc,
                        alt: listing.title,
                        className: "w-full h-full object-cover"
                    }, void 0, false, {
                        fileName: "[project]/src/components/ListingMap.tsx",
                        lineNumber: 49,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "absolute top-2.5 right-2.5 z-10 px-2.5 py-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm text-[10px] font-extrabold rounded-md shadow-sm border border-gray-200/40 dark:border-slate-800/40",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                            className: isJob ? "text-blue-600 dark:text-blue-400" : "text-emerald-600 dark:text-emerald-400",
                            children: isJob ? listing.salary_range : `$${listing.price_per_week}/wk`
                        }, void 0, false, {
                            fileName: "[project]/src/components/ListingMap.tsx",
                            lineNumber: 57,
                            columnNumber: 21
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/ListingMap.tsx",
                        lineNumber: 56,
                        columnNumber: 17
                    }, this),
                    total > 1 && /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "absolute inset-x-0 bottom-2.5 px-2.5 flex justify-between items-center z-10",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: handlePrev,
                                className: "w-6 h-6 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm flex items-center justify-center text-gray-700 dark:text-slate-200 shadow hover:bg-white transition-all cursor-pointer border border-gray-100 dark:border-slate-800",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                    xmlns: "http://www.w3.org/2000/svg",
                                    width: "12",
                                    height: "12",
                                    viewBox: "0 0 24 24",
                                    fill: "none",
                                    stroke: "currentColor",
                                    strokeWidth: 3,
                                    strokeLinecap: "round",
                                    strokeLinejoin: "round",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                        d: "m15 18-6-6 6-6"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/ListingMap.tsx",
                                        lineNumber: 71,
                                        columnNumber: 207
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/ListingMap.tsx",
                                    lineNumber: 71,
                                    columnNumber: 29
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/ListingMap.tsx",
                                lineNumber: 66,
                                columnNumber: 25
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "px-2.5 py-0.5 rounded-full bg-black/75 text-white text-[9px] font-black tracking-wider shadow-sm select-none",
                                children: [
                                    index + 1,
                                    " / ",
                                    total
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/ListingMap.tsx",
                                lineNumber: 75,
                                columnNumber: 25
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("button", {
                                type: "button",
                                onClick: handleNext,
                                className: "w-6 h-6 rounded-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm flex items-center justify-center text-gray-700 dark:text-slate-200 shadow hover:bg-white transition-all cursor-pointer border border-gray-100 dark:border-slate-800",
                                children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                    xmlns: "http://www.w3.org/2000/svg",
                                    width: "12",
                                    height: "12",
                                    viewBox: "0 0 24 24",
                                    fill: "none",
                                    stroke: "currentColor",
                                    strokeWidth: 3,
                                    strokeLinecap: "round",
                                    strokeLinejoin: "round",
                                    children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                        d: "m9 18 6-6-6-6"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/ListingMap.tsx",
                                        lineNumber: 85,
                                        columnNumber: 207
                                    }, this)
                                }, void 0, false, {
                                    fileName: "[project]/src/components/ListingMap.tsx",
                                    lineNumber: 85,
                                    columnNumber: 29
                                }, this)
                            }, void 0, false, {
                                fileName: "[project]/src/components/ListingMap.tsx",
                                lineNumber: 80,
                                columnNumber: 25
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/ListingMap.tsx",
                        lineNumber: 64,
                        columnNumber: 21
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/ListingMap.tsx",
                lineNumber: 48,
                columnNumber: 13
            }, this),
            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                className: "p-3.5 flex flex-col gap-1.5",
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("h3", {
                        className: "text-xs font-bold text-gray-900 dark:text-slate-100 line-clamp-1 leading-snug",
                        children: listing.title
                    }, void 0, false, {
                        fileName: "[project]/src/components/ListingMap.tsx",
                        lineNumber: 92,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "flex items-center gap-1 text-[10px] text-gray-500 dark:text-slate-400 font-medium",
                        children: [
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("svg", {
                                xmlns: "http://www.w3.org/2000/svg",
                                width: "10",
                                height: "10",
                                viewBox: "0 0 24 24",
                                fill: "none",
                                stroke: "currentColor",
                                strokeWidth: 2.5,
                                className: "w-3 text-indigo-500 shrink-0",
                                children: [
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("path", {
                                        d: "M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/ListingMap.tsx",
                                        lineNumber: 96,
                                        columnNumber: 197
                                    }, this),
                                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("circle", {
                                        cx: "12",
                                        cy: "10",
                                        r: "3"
                                    }, void 0, false, {
                                        fileName: "[project]/src/components/ListingMap.tsx",
                                        lineNumber: 96,
                                        columnNumber: 255
                                    }, this)
                                ]
                            }, void 0, true, {
                                fileName: "[project]/src/components/ListingMap.tsx",
                                lineNumber: 96,
                                columnNumber: 21
                            }, this),
                            /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "truncate",
                                children: listing.location
                            }, void 0, false, {
                                fileName: "[project]/src/components/ListingMap.tsx",
                                lineNumber: 97,
                                columnNumber: 21
                            }, this)
                        ]
                    }, void 0, true, {
                        fileName: "[project]/src/components/ListingMap.tsx",
                        lineNumber: 95,
                        columnNumber: 17
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(__TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$client$2f$app$2d$dir$2f$link$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"], {
                        href: detailLink,
                        className: `mt-2.5 w-full py-2.5 rounded-xl text-center text-xs font-bold !text-white transition-all shadow-sm ${isJob ? 'bg-blue-600 hover:bg-blue-700 shadow-blue-500/10' : 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/10'}`,
                        children: "View Details"
                    }, void 0, false, {
                        fileName: "[project]/src/components/ListingMap.tsx",
                        lineNumber: 100,
                        columnNumber: 17
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/ListingMap.tsx",
                lineNumber: 91,
                columnNumber: 13
            }, this)
        ]
    }, void 0, true, {
        fileName: "[project]/src/components/ListingMap.tsx",
        lineNumber: 46,
        columnNumber: 9
    }, this);
}
_s(MapPopupCard, "x2oTrUAHknTo02Ld7gcDOqaxQ8E=");
_c4 = MapPopupCard;
// Parses coordinates and returns a user-friendly condensed tag
const getGroupTag = (listings)=>{
    if (listings.length === 1) {
        const l = listings[0];
        const isJob = l.type === 'job';
        if (isJob) {
            const salary = l.salary_range || '';
            const isYearly = salary.toLowerCase().includes('year') || salary.toLowerCase().includes('yr');
            const match = salary.match(/\$\d+k?/);
            return match ? `${match[0]}${isYearly ? '/y' : '/h'}` : 'Job';
        } else {
            return l.price_per_week ? `$${l.price_per_week}/w` : 'Room';
        }
    }
    // Multiple listings: find the minimum price and append '+'
    const isJob = listings[0].type === 'job';
    let minPrice = Infinity;
    let hasK = false;
    let isYearly = false;
    for (const l of listings){
        if (isJob) {
            const salary = l.salary_range || '';
            if (salary.toLowerCase().includes('year') || salary.toLowerCase().includes('yr')) {
                isYearly = true;
            }
            if (salary.toLowerCase().includes('k')) {
                hasK = true;
            }
            const match = salary.match(/\d+/);
            if (match) {
                const val = parseInt(match[0]);
                if (val < minPrice) minPrice = val;
            }
        } else {
            const val = parseInt(l.price_per_week);
            if (!isNaN(val)) {
                if (val < minPrice) minPrice = val;
            }
        }
    }
    if (minPrice === Infinity) {
        return isJob ? 'Jobs' : 'Rooms';
    }
    if (isJob) {
        return `$${minPrice}${hasK ? 'k' : ''}+${isYearly ? '/y' : '/h'}`;
    }
    return `$${minPrice}+/w`;
};
const createCustomIcon = (listings)=>{
    const first = listings[0];
    const isJob = first.type === 'job';
    const isMultiple = listings.length > 1;
    // Parse tag
    const shortTag = getGroupTag(listings);
    // Set colors: Job = Blue/Indigo, Room = Emerald/Teal
    const bgGradient = isJob ? 'from-blue-600 to-indigo-600 dark:from-blue-500 dark:to-indigo-500 shadow-indigo-500/35' : 'from-emerald-600 to-teal-600 dark:from-emerald-500 dark:to-teal-500 shadow-teal-500/35';
    const pointerBg = isJob ? 'bg-indigo-600 dark:bg-indigo-500' : 'bg-teal-600 dark:bg-teal-500';
    // SVG icon templates
    const iconSvg = isJob ? `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/></svg>` : `<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="w-3.5 h-3.5"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`;
    return __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$leaflet$2f$dist$2f$leaflet$2d$src$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["default"].divIcon({
        className: '!border-0 !bg-transparent',
        html: `
            <div class="relative flex flex-col items-center group">
                <div class="flex items-center gap-1.5 px-3 py-2 rounded-full bg-gradient-to-r ${bgGradient} text-white font-black text-xs shadow-md border border-white/20 whitespace-nowrap transition-transform duration-150 transform hover:scale-105 active:scale-95">
                    ${iconSvg}
                    <span>${shortTag}</span>
                    ${isMultiple ? `<span class="ml-1 bg-white/25 text-[9px] px-1.5 py-0.5 rounded-full font-black select-none">${listings.length}</span>` : ''}
                </div>
                <!-- Pointer -->
                <div class="w-2 h-2 -mt-1 rotate-45 ${pointerBg} border-r border-b border-white/10 shadow-sm"></div>
            </div>
        `,
        iconSize: [
            110,
            38
        ],
        iconAnchor: [
            55,
            38
        ],
        popupAnchor: [
            0,
            -38
        ]
    });
};
const GEO_CACHE_KEY = 'settleau_geocode_cache_v1';
const GEO_CACHE_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const normalize = (s)=>s.trim().toLowerCase().replace(/\s+/g, ' ');
const loadCache = ()=>{
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    try {
        const raw = localStorage.getItem(GEO_CACHE_KEY);
        if (!raw) return {};
        const parsed = JSON.parse(raw);
        const now = Date.now();
        // prune expired entries
        for (const k of Object.keys(parsed)){
            if (now - parsed[k].t > GEO_CACHE_TTL_MS) delete parsed[k];
        }
        return parsed;
    } catch  {
        return {};
    }
};
const saveCache = (cache)=>{
    if ("TURBOPACK compile-time falsy", 0) //TURBOPACK unreachable
    ;
    try {
        localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cache));
    } catch  {}
};
function ListingMap({ listings }) {
    _s1();
    const [markers, setMarkers] = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useState"])([]);
    const cacheRef = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useRef"])({});
    // Hydrate cache once and seed markers from anything we already know.
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "ListingMap.useEffect": ()=>{
            cacheRef.current = loadCache();
        }
    }["ListingMap.useEffect"], []);
    // Use server-provided lat/lon when available; only listings without server coords need client geocoding.
    const { preGeocoded, buckets } = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "ListingMap.useMemo": ()=>{
            const pre = [];
            const map = new Map();
            for (const l of listings){
                const lat = typeof l.latitude === 'number' ? l.latitude : parseFloat(l.latitude);
                const lon = typeof l.longitude === 'number' ? l.longitude : parseFloat(l.longitude);
                if (!isNaN(lat) && !isNaN(lon) && lat !== 0 && lon !== 0) {
                    pre.push({
                        ...l,
                        lat,
                        lon
                    });
                    continue;
                }
                if (!l.location) continue;
                const key = normalize(l.location);
                const arr = map.get(key) || [];
                arr.push(l);
                map.set(key, arr);
            }
            return {
                preGeocoded: pre,
                buckets: map
            };
        }
    }["ListingMap.useMemo"], [
        listings
    ]);
    (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useEffect"])({
        "ListingMap.useEffect": ()=>{
            let active = true;
            const run = {
                "ListingMap.useEffect.run": async ()=>{
                    const cache = cacheRef.current;
                    const seedMarkers = [
                        ...preGeocoded
                    ];
                    const queue = [];
                    for (const [key, group] of buckets.entries()){
                        const hit = cache[key];
                        if (hit && 'lat' in hit) {
                            for (const l of group)seedMarkers.push({
                                ...l,
                                lat: hit.lat,
                                lon: hit.lon
                            });
                        } else if (hit && 'miss' in hit) {
                        // known miss within TTL — skip silently
                        } else {
                            queue.push({
                                key,
                                rawLocation: group[0].location,
                                group
                            });
                        }
                    }
                    // Render anything cached or pre-geocoded immediately so the map populates instantly.
                    if (active) setMarkers(seedMarkers);
                    if (queue.length === 0) return;
                    for (const { key, rawLocation, group } of queue){
                        if (!active) break;
                        try {
                            const searchQuery = rawLocation.toLowerCase().includes('australia') ? rawLocation : `${rawLocation}, Australia`;
                            const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1&countrycodes=au&email=info@settleau.com`, {
                                headers: {
                                    'Accept': 'application/json'
                                }
                            });
                            if (res.ok) {
                                const data = await res.json();
                                if (data && data.length > 0) {
                                    const lat = parseFloat(data[0].lat);
                                    const lon = parseFloat(data[0].lon);
                                    cache[key] = {
                                        lat,
                                        lon,
                                        t: Date.now()
                                    };
                                    if (active) {
                                        setMarkers({
                                            "ListingMap.useEffect.run": (prev)=>{
                                                const existing = new Set(prev.map({
                                                    "ListingMap.useEffect.run": (m)=>m.id
                                                }["ListingMap.useEffect.run"]));
                                                const additions = group.filter({
                                                    "ListingMap.useEffect.run.additions": (l)=>!existing.has(l.id)
                                                }["ListingMap.useEffect.run.additions"]).map({
                                                    "ListingMap.useEffect.run.additions": (l)=>({
                                                            ...l,
                                                            lat,
                                                            lon
                                                        })
                                                }["ListingMap.useEffect.run.additions"]);
                                                return additions.length ? [
                                                    ...prev,
                                                    ...additions
                                                ] : prev;
                                            }
                                        }["ListingMap.useEffect.run"]);
                                    }
                                } else {
                                    cache[key] = {
                                        miss: true,
                                        t: Date.now()
                                    };
                                }
                            }
                        } catch (e) {
                            console.warn('Geocoding failed:', rawLocation, e);
                        }
                        // Persist after each successful call so partial progress survives reloads.
                        saveCache(cache);
                        // Nominatim usage policy: ~1 req/sec for misses only.
                        if (active) await new Promise({
                            "ListingMap.useEffect.run": (r)=>setTimeout(r, 1000)
                        }["ListingMap.useEffect.run"]);
                    }
                }
            }["ListingMap.useEffect.run"];
            run();
            return ({
                "ListingMap.useEffect": ()=>{
                    active = false;
                }
            })["ListingMap.useEffect"];
        }
    }["ListingMap.useEffect"], [
        buckets,
        preGeocoded
    ]);
    // Group overlapping markers dynamically in render phase (within ~1.1 meters)
    const groupedMarkers = (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$index$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["useMemo"])({
        "ListingMap.useMemo[groupedMarkers]": ()=>{
            const groups = {};
            for (const m of markers){
                const key = `${m.lat.toFixed(5)},${m.lon.toFixed(5)}`;
                if (!groups[key]) {
                    groups[key] = {
                        lat: m.lat,
                        lon: m.lon,
                        listings: []
                    };
                }
                groups[key].listings.push(m);
            }
            return Object.values(groups);
        }
    }["ListingMap.useMemo[groupedMarkers]"], [
        markers
    ]);
    if (markers.length === 0) {
        let defaultLat = -12.4634;
        let defaultLon = 130.8456;
        if ("TURBOPACK compile-time truthy", 1) {
            const savedLoc = localStorage.getItem('user_geolocation');
            if (savedLoc && savedLoc.includes(',')) {
                const parts = savedLoc.split(',');
                if (parts.length === 2 && !isNaN(parseFloat(parts[0])) && !isNaN(parseFloat(parts[1]))) {
                    defaultLat = parseFloat(parts[0]);
                    defaultLon = parseFloat(parts[1]);
                }
            }
        }
        return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
            className: "h-[600px] w-full rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-slate-700 relative z-0",
            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(MapContainer, {
                center: [
                    defaultLat,
                    defaultLon
                ],
                zoom: 12,
                scrollWheelZoom: false,
                style: {
                    height: '100%',
                    width: '100%'
                },
                children: [
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(TileLayer, {
                        url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
                        attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>'
                    }, void 0, false, {
                        fileName: "[project]/src/components/ListingMap.tsx",
                        lineNumber: 364,
                        columnNumber: 21
                    }, this),
                    /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                        className: "absolute inset-0 z-[10] flex items-center justify-center pointer-events-none",
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
                            className: "bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm px-6 py-3 rounded-full shadow-xl border border-gray-100 dark:border-slate-800 animate-pulse",
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("span", {
                                className: "text-gray-600 dark:text-slate-300 font-medium",
                                children: "Loading map listings..."
                            }, void 0, false, {
                                fileName: "[project]/src/components/ListingMap.tsx",
                                lineNumber: 370,
                                columnNumber: 29
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/ListingMap.tsx",
                            lineNumber: 369,
                            columnNumber: 25
                        }, this)
                    }, void 0, false, {
                        fileName: "[project]/src/components/ListingMap.tsx",
                        lineNumber: 368,
                        columnNumber: 21
                    }, this)
                ]
            }, void 0, true, {
                fileName: "[project]/src/components/ListingMap.tsx",
                lineNumber: 363,
                columnNumber: 17
            }, this)
        }, void 0, false, {
            fileName: "[project]/src/components/ListingMap.tsx",
            lineNumber: 362,
            columnNumber: 13
        }, this);
    }
    const centerLat = groupedMarkers[0].lat;
    const centerLon = groupedMarkers[0].lon;
    return /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])("div", {
        className: "h-[600px] w-full rounded-2xl overflow-hidden shadow-lg border border-gray-200 dark:border-slate-700 relative z-0",
        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(MapContainer, {
            center: [
                centerLat,
                centerLon
            ],
            zoom: 12,
            scrollWheelZoom: false,
            style: {
                height: '100%',
                width: '100%'
            },
            children: [
                /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(TileLayer, {
                    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png",
                    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors © <a href="https://carto.com/attributions">CARTO</a>'
                }, void 0, false, {
                    fileName: "[project]/src/components/ListingMap.tsx",
                    lineNumber: 384,
                    columnNumber: 17
                }, this),
                groupedMarkers.map((group, idx)=>/*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Marker, {
                        position: [
                            group.lat,
                            group.lon
                        ],
                        icon: createCustomIcon(group.listings),
                        children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(Popup, {
                            className: "custom-popup",
                            autoPanPadding: [
                                50,
                                50
                            ],
                            children: /*#__PURE__*/ (0, __TURBOPACK__imported__module__$5b$project$5d2f$node_modules$2f$next$2f$dist$2f$compiled$2f$react$2f$jsx$2d$dev$2d$runtime$2e$js__$5b$app$2d$client$5d$__$28$ecmascript$29$__["jsxDEV"])(MapPopupCard, {
                                listings: group.listings
                            }, void 0, false, {
                                fileName: "[project]/src/components/ListingMap.tsx",
                                lineNumber: 391,
                                columnNumber: 29
                            }, this)
                        }, void 0, false, {
                            fileName: "[project]/src/components/ListingMap.tsx",
                            lineNumber: 390,
                            columnNumber: 25
                        }, this)
                    }, idx, false, {
                        fileName: "[project]/src/components/ListingMap.tsx",
                        lineNumber: 389,
                        columnNumber: 21
                    }, this))
            ]
        }, void 0, true, {
            fileName: "[project]/src/components/ListingMap.tsx",
            lineNumber: 383,
            columnNumber: 13
        }, this)
    }, void 0, false, {
        fileName: "[project]/src/components/ListingMap.tsx",
        lineNumber: 382,
        columnNumber: 9
    }, this);
}
_s1(ListingMap, "JKHYy0sUGdYRFjjRP87VMtsygu4=");
_c5 = ListingMap;
var _c, _c1, _c2, _c3, _c4, _c5;
__turbopack_context__.k.register(_c, "MapContainer");
__turbopack_context__.k.register(_c1, "TileLayer");
__turbopack_context__.k.register(_c2, "Marker");
__turbopack_context__.k.register(_c3, "Popup");
__turbopack_context__.k.register(_c4, "MapPopupCard");
__turbopack_context__.k.register(_c5, "ListingMap");
if (typeof globalThis.$RefreshHelpers$ === 'object' && globalThis.$RefreshHelpers !== null) {
    __turbopack_context__.k.registerExports(__turbopack_context__.m, globalThis.$RefreshHelpers$);
}
}),
"[project]/src/components/ListingMap.tsx [app-client] (ecmascript, next/dynamic entry)", ((__turbopack_context__) => {

__turbopack_context__.n(__turbopack_context__.i("[project]/src/components/ListingMap.tsx [app-client] (ecmascript)"));
}),
]);

//# sourceMappingURL=src_components_ListingMap_tsx_0_vkpa-._.js.map