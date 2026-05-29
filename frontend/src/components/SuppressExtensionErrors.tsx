"use client";

import { useEffect } from "react";

/**
 * Suppresses uncaught errors that originate from browser extensions
 * (e.g. location-spoofing, ad-blockers, password managers) so they
 * don't pollute the Next.js dev-mode error overlay or Sentry/logging
 * in production. test
 *
 * Mount once in the root layout — the component renders nothing.
 */
export default function SuppressExtensionErrors() {
    useEffect(() => {
        const isExtensionError = (event: ErrorEvent): boolean => {
            // 1. Check if the error's filename points to a browser extension.
            if (
                event.filename &&
                (event.filename.startsWith("chrome-extension://") ||
                    event.filename.startsWith("moz-extension://") ||
                    event.filename.startsWith("safari-extension://"))
            ) {
                return true;
            }

            // 2. Check the stack trace for extension URLs.
            const stack = event.error?.stack ?? "";
            if (
                stack.includes("chrome-extension://") ||
                stack.includes("moz-extension://") ||
                stack.includes("safari-extension://")
            ) {
                return true;
            }

            // 3. Heuristic: some extensions inject content scripts that eval
            //    code in the page scope. Match the known location-spoofing
            //    pattern ("settle is not defined" from an eval with no filename).
            if (
                event.message?.includes("is not defined") &&
                !event.filename &&
                event.colno === 0 &&
                event.lineno === 0
            ) {
                return true;
            }

            return false;
        };

        const onError = (event: ErrorEvent) => {
            if (isExtensionError(event)) {
                event.stopImmediatePropagation();
                event.preventDefault();
            }
        };

        const onUnhandledRejection = (event: PromiseRejectionEvent) => {
            const msg = event.reason?.message ?? String(event.reason ?? "");
            const stack = event.reason?.stack ?? "";
            if (
                msg.includes("chrome-extension://") ||
                msg.includes("moz-extension://") ||
                stack.includes("chrome-extension://") ||
                stack.includes("moz-extension://") ||
                stack.includes("safari-extension://")
            ) {
                event.stopImmediatePropagation();
                event.preventDefault();
            }
        };

        // Use `capture: true` so we intercept before React/Next.js error handlers.
        window.addEventListener("error", onError, true);
        window.addEventListener("unhandledrejection", onUnhandledRejection, true);
        return () => {
            window.removeEventListener("error", onError, true);
            window.removeEventListener("unhandledrejection", onUnhandledRejection, true);
        };
    }, []);

    return null;
}
