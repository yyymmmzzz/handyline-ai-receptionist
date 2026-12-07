import type { Metadata } from "next";
import LandingClient from "./landing-client";

export const metadata: Metadata = {
  title: "HandyLine AI — An AI phone receptionist for home services contractors",
  description:
    "HandyLine answers the calls you can't get to, quotes from your own price list, and hands you a complete work order — transcript, summary and recording included.",
  openGraph: {
    title: "HandyLine AI — Every call answered. Every job written down.",
    description:
      "An AI phone receptionist for home services contractors. Quotes from your price list, captures the job, and tells you when it isn't sure.",
    type: "website",
  },
};

/**
 * /landing — the public marketing site.
 *
 * The page is a server component so the metadata is emitted server-side; all
 * the motion lives in ./landing-client.tsx.
 *
 * Two things are deliberately absent: prices (none are approved) and a
 * customer name (no permission to publish one). The headline numbers live in
 * the DATA block at the top of landing-client.tsx — change them there.
 */
export default function LandingPage() {
  return (
    <>
      {/* If scripting never runs, the reveal animations would leave the page
          blank. Force everything visible. */}
      <noscript>
        <style>{`.reveal,.reveal-scale{opacity:1!important;transform:none!important}`}</style>
      </noscript>
      <LandingClient />
    </>
  );
}
