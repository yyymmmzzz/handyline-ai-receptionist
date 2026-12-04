"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getBrowserClient } from "@/lib/supabase-browser";

interface Me {
  email: string | null;
  role: "owner" | "admin";
  companyName: string | null;
}

/**
 * Signed-in identity in the header, plus sign-out.
 *
 * Renders nothing on public pages and on /login, where /api/me answers 401.
 */
export default function HeaderUser() {
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: Me | null) => {
        if (!cancelled) setMe(data);
      })
      .catch(() => {
        if (!cancelled) setMe(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!me) return null;

  async function signOut() {
    await getBrowserClient().auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      {me.role === "admin" && (
        <Link href="/admin" className="text-gray-700 underline hover:text-gray-900">
          Tenants
        </Link>
      )}
      <span className="text-gray-600">
        {me.companyName ?? "All tenants"}
        {me.role === "admin" && (
          <span className="ml-2 rounded bg-gray-100 px-1.5 py-0.5 text-xs text-gray-600">admin</span>
        )}
      </span>
      <span className="hidden sm:inline text-gray-500">{me.email}</span>
      <button
        type="button"
        onClick={signOut}
        className="text-gray-600 underline hover:text-gray-900"
      >
        Sign out
      </button>
    </div>
  );
}
