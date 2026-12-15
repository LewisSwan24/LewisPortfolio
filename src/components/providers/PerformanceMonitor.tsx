"use client";

import { useEffect } from "react";
import { installErrorReporting } from "@/lib/client-errors";

// v7.2 block 1: listen as soon as this module loads in the browser. A useEffect
// here ran only after the whole page had hydrated (this component is the last in
// the layout), so anything thrown while a slow page was hydrating was lost. The
// layout never unmounts, so the listener is never released.
if (typeof window !== "undefined") installErrorReporting(window);

/**
 * Client-side performance monitoring component
 * Loads and initializes Web Vitals tracking. Uncaught errors and unhandled
 * rejections (v7.1 block 7) are reported to /api/errors from module load above.
 */
export function PerformanceMonitor() {
    useEffect(() => {
        // Dynamically import web vitals to avoid SSR issues
        import("@/lib/web-vitals")
            .then(({ reportWebVitals }) => {
                reportWebVitals();
            })
            .catch((error) => {
                console.error("Failed to load web vitals:", error);
            });
    }, []);

    return null;
}
