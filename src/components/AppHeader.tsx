"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import HeaderUser from "@/components/HeaderUser";

/**
 * The dashboard header from the root layout.
 *
 * It is hidden on /landing: the marketing site is public and brings its own
 * nav, and showing "Work Orders / Settings / demo" above a page we send to
 * prospects is both ugly and a map of the app.
 */
export default function AppHeader() {
  const pathname = usePathname();

  if (pathname?.startsWith("/landing")) return null;

  return (
    <header className="bg-white border-b border-gray-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2">
              <div
                className="h-8 w-8 rounded-lg flex items-center justify-center text-white font-bold"
                style={{ backgroundColor: "#e87a1e" }}
              >
                H
              </div>
              <span className="text-lg font-semibold text-gray-900">HandyLine AI</span>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded">demo</span>
            </Link>
            <nav className="hidden md:flex items-center gap-6 text-sm">
              <Link href="/" className="text-gray-700 hover:text-gray-900">
                Work Orders
              </Link>
              <Link
                href="/landing"
                className="text-gray-700 hover:text-gray-900"
                target="_blank"
                rel="noopener noreferrer"
              >
                Marketing Page ↗
              </Link>
              <Link href="/config" className="text-gray-700 hover:text-gray-900">
                Settings
              </Link>
            </nav>
          </div>
          <HeaderUser />
        </div>
      </div>
    </header>
  );
}
