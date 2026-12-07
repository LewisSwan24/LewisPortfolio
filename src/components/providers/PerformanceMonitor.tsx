"use client";

import { useEffect } from "react";
import { installErrorReporting } from "@/lib/client-errors";

/**
 * Client-side performance monitoring component
 * Loads and initializes Web Vitals tracking, and (v7.1 block 7) reports
 * uncaught errors and unhandled rejections to /api/errors
 */
export function PerformanceMonitor() {
    useEffect(() => installErrorReporting(window), []);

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
