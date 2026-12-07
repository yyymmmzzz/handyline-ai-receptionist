import type { Metadata } from "next";
import Link from "next/link";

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

const ACCENT = "#e87a1e";
const CONTACT = "mailto:zhangyimo@yahoo.com?subject=HandyLine%20AI%20—%20quote%20request";

/**
 * /landing — the public marketing site.
 *
 * Every claim on this page is something the product actually does today, and
 * every number comes from the production call log. Three things are
 * deliberately absent:
 *
 *   - prices (none are approved yet)
 *   - a customer name (we do not have permission to publish one)
 *   - phone/SMS escalation (that path depends on a carrier account that is not
 *     live yet — do not advertise it until it is)
 *
 * Re-check the numbers against `work_orders where data_source = 'production'`
 * before changing them.
 */
export default function LandingPage() {
  return (
    <div className="bg-[#fafaf8] text-[#14181a]">
      <MarketingNav />
      <Hero />
      <Proof />
      <Problem />
      <HowItWorks />
      <WhatYouGet />
      <WhereItStops />
      <Pricing />
      <Faq />
      <FinalCta />
      <MarketingFooter />
    </div>
  );
}

function MarketingNav() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#e6e6e4] bg-[#fafaf8]/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/landing" className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white"
            style={{ backgroundColor: ACCENT }}
          >
            H
          </span>
          <span className="text-lg font-semibold tracking-tight">HandyLine AI</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm text-[#5b6165] md:flex">
          <a href="#how-it-works" className="hover:text-[#14181a]">
            How it works
          </a>
          <a href="#what-you-get" className="hover:text-[#14181a]">
            What you get
          </a>
          <a href="#limits" className="hover:text-[#14181a]">
            Where it stops
          </a>
          <a href="#pricing" className="hover:text-[#14181a]">
            Pricing
          </a>
          <a href="#faq" className="hover:text-[#14181a]">
            FAQ
          </a>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/preview"
            className="hidden text-sm text-[#5b6165] underline-offset-4 hover:text-[#14181a] hover:underline sm:inline"
          >
            See the dashboard
          </Link>
          <a
            href={CONTACT}
            className="rounded-lg px-4 py-2 text-sm font-semibold text-white"
            style={{ backgroundColor: ACCENT }}
          >
            Get a quote
          </a>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-5 pb-16 pt-14 md:pb-24 md:pt-20">
      <div className="grid items-start gap-12 md:grid-cols-12">
        <div className="md:col-span-7">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5b6165]">
            For home services contractors
          </p>
          <h1 className="mt-4 text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl md:text-[56px]">
            Every call answered.
            <br />
            Every job written down.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#5b6165]">
            HandyLine is an AI phone receptionist for contractors. It answers the
            line you can&apos;t get to, quotes from your own price list, and hands
            you a complete work order — transcript, summary and recording
            included.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a
              href={CONTACT}
              className="rounded-lg px-6 py-3 text-base font-semibold text-white shadow-sm"
              style={{ backgroundColor: ACCENT }}
            >
              Get a quote
            </a>
            <Link
              href="/preview"
              className="rounded-lg border border-[#14181a] px-6 py-3 text-base font-semibold text-[#14181a] hover:bg-[#14181a] hover:text-white"
            >
              See a sample dashboard
            </Link>
          </div>

          <p className="mt-4 text-xs text-[#8a9094]">
            The dashboard link opens a demo with sample data — no login needed.
          </p>
        </div>

        <div className="md:col-span-5">
          <CallCard />
        </div>
      </div>
    </section>
  );
}

/**
 * An illustrative exchange, not a real transcript — no customer data, and the
 * business name is left as a placeholder on purpose.
 */
function CallCard() {
  const lines: { who: "ai" | "caller"; text: string }[] = [
    { who: "ai", text: "[Your business] service desk. What's the issue?" },
    { who: "caller", text: "My AC stopped blowing cold. It's 102 outside." },
    { who: "ai", text: "AC repair, we do that. What's your ZIP?" },
    { who: "caller", text: "77002" },
    {
      who: "ai",
      text: "You're in our area. Diagnostic is $89, most AC repairs run $150–$600. Can you do Thursday morning?",
    },
    { who: "caller", text: "Thursday works." },
    {
      who: "ai",
      text: "Got it — the owners will confirm. What's the best number for you?",
    },
  ];

  return (
    <div className="rounded-2xl bg-[#14181a] p-5 text-sm text-[#e8eaeb] shadow-lg">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <span className="text-xs font-semibold uppercase tracking-wider text-white/50">
          Illustrative call
        </span>
        <span className="text-xs text-white/40">not a real transcript</span>
      </div>

      <div className="mt-4 space-y-3">
        {lines.map((line, i) => (
          <div key={i} className={line.who === "caller" ? "pl-6" : "pr-6"}>
            <p
              className={
                line.who === "ai"
                  ? "text-white/55"
                  : "rounded-lg bg-white/10 px-3 py-2 text-white"
              }
            >
              {line.text}
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-white/10 bg-white/5 p-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/50">
          Work order created
        </p>
        <p className="mt-1 text-xs leading-relaxed text-white/70">
          AC not cooling · ZIP 77002 · Thursday morning · quote $150–$600 + $89
          diagnostic · transcript and recording attached · waiting for you to
          confirm.
        </p>
      </div>
    </div>
  );
}

function Proof() {
  const stats = [
    { number: "36", label: "live calls answered for two small businesses" },
    { number: "100%", label: "of those calls captured a callback number" },
    { number: "53%", label: "were handed to a person instead of being booked" },
  ];

  return (
    <section className="border-y border-[#e6e6e4] bg-white">
      <div className="mx-auto max-w-6xl px-5 py-12">
        <div className="grid gap-8 sm:grid-cols-3">
          {stats.map((s) => (
            <div key={s.label}>
              <p className="text-4xl font-bold tracking-tight" style={{ color: ACCENT }}>
                {s.number}
              </p>
              <p className="mt-1 text-sm text-[#5b6165]">{s.label}</p>
            </div>
          ))}
        </div>
        <p className="mt-8 text-xs text-[#8a9094]">
          Measured across 36 live calls for two small businesses, August–October
          2026. We publish what we measured, not what would sound better.
        </p>
      </div>
    </section>
  );
}

function Problem() {
  const cards = [
    {
      title: "You're on a job",
      body: "Nobody can answer a phone with both hands inside a panel. The call goes to voicemail, and the caller dials the next name on the list.",
    },
    {
      title: "It's after hours",
      body: "A burst pipe at 11pm is not going to wait for your office hours. Neither is the person who found you on Google.",
    },
    {
      title: "A voicemail tells you nothing",
      body: "\"Call me back\" is not a work order. You still don't know the issue, the address, the timing, or whether it's a $200 job or a $2,000 one.",
    },
  ];

  return (
    <section className="mx-auto max-w-6xl px-5 py-20">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5b6165]">
        The problem
      </p>
      <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
        The call you don&apos;t answer goes to whoever does.
      </h2>
      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {cards.map((c) => (
          <div
            key={c.title}
            className="rounded-xl border border-[#e6e6e4] bg-white p-6"
          >
            <h3 className="text-base font-semibold">{c.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5b6165]">{c.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "It answers",
      body: "Your dedicated line picks up, day or night. Callers hear your business name — not ours.",
    },
    {
      n: "02",
      title: "It asks what's wrong",
      body: "The issue, the ZIP, the timing. Short questions, no hold music, no transfers.",
    },
    {
      n: "03",
      title: "It checks your business",
      body: "Your trades, your service area, your hours, your price list. Not a generic script.",
    },
    {
      n: "04",
      title: "It decides",
      body: "Book it, flag it urgent, hand it to you, or refer it out. When it isn't sure, it says so instead of guessing.",
    },
    {
      n: "05",
      title: "It writes it down",
      body: "A work order with the caller's number, the issue, the timing, the quote, the transcript and the recording.",
    },
  ];

  return (
    <section id="how-it-works" className="border-t border-[#e6e6e4] bg-white">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5b6165]">
          How it works
        </p>
        <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          From ring to work order, without you touching the phone.
        </h2>

        <ol className="mt-12 grid gap-8 md:grid-cols-5">
          {steps.map((s) => (
            <li key={s.n}>
              <span className="text-xs font-bold tracking-widest text-[#8a9094]">
                {s.n}
              </span>
              <h3 className="mt-2 text-base font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#5b6165]">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function WhatYouGet() {
  const items = [
    {
      title: "Your own line — your number stays yours",
      body: "You keep the business number your customers already have. We add a second line for the AI, so you can always tell which calls came through it.",
    },
    {
      title: "Your prices, not a generic range",
      body: "It quotes from the price list you give us, for the trades you accept, inside the service area you set. Anything else gets referred out.",
    },
    {
      title: "A work order for every call",
      body: "Issue, address, ZIP, timing, callback number, what was quoted. Not a voicemail you have to decode.",
    },
    {
      title: "Transcripts, summaries and recordings",
      body: "Read any call back in full, or listen to it. If a caller claims you promised something, you can check.",
    },
    {
      title: "Urgent calls get flagged, not buried",
      body: "A gas smell is not a Saturday job. On an urgent call it gives safety instructions first, then marks the job urgent with the reason attached — so it's the one you call back first.",
    },
    {
      title: "A dashboard that doesn't hide failures",
      body: "If a notification to you failed to send, the dashboard says so on the job itself. You will never find out a week later that you were never told.",
    },
  ];

  return (
    <section id="what-you-get" className="mx-auto max-w-6xl px-5 py-20">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5b6165]">
        What you get
      </p>
      <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
        Built around how a one-truck shop actually runs.
      </h2>
      <div className="mt-12 grid gap-6 md:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.title}
            className="rounded-xl border border-[#e6e6e4] bg-white p-6"
          >
            <h3 className="text-base font-semibold">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#5b6165]">{item.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function WhereItStops() {
  const limits = [
    {
      title: "It won't invent a price",
      body: "If the job isn't in your price list, it takes a number and flags it for you. A wrong quote costs you the job; a callback costs you thirty seconds.",
    },
    {
      title: "It won't book a slot it can't see",
      body: "It captures when the customer is free. You confirm the appointment. It does not pretend to know your calendar.",
    },
    {
      title: "It won't pretend to know",
      body: "In 19 of our first 36 live calls it handed the call to a person rather than forcing a booking. A caller who only asked about prices is not a lead, and it says so.",
    },
    {
      title: "It won't replace you",
      body: "Some calls need a person. The point is that those are the calls you choose to take, not the ones you happened to be near the phone for.",
    },
  ];

  return (
    <section id="limits" className="bg-[#14181a] text-white">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/50">
          Where it stops
        </p>
        <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          What it will not do.
        </h2>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-white/60">
          An AI that sounds confident and is wrong is worse than a voicemail.
          These are the lines we drew on purpose.
        </p>

        <div className="mt-12 grid gap-6 md:grid-cols-2">
          {limits.map((l) => (
            <div key={l.title} className="rounded-xl border border-white/10 p-6">
              <h3 className="text-base font-semibold">{l.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{l.body}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * No numbers here on purpose: no price has been approved. The list on the
 * right is what every setup includes operationally, not a pricing promise.
 */
function Pricing() {
  const included = [
    "A dedicated AI line that answers with your business name",
    "Your price list, trades, service area and hours configured in",
    "A work order for every call — issue, ZIP, timing, callback number, quote",
    "Transcripts, summaries, and recordings where the carrier provides one",
    "A dashboard for you and your team, with a sign-in per person",
    "Changes when your prices, hours or coverage change",
  ];

  return (
    <section id="pricing" className="mx-auto max-w-6xl px-5 py-20">
      <div className="grid gap-10 md:grid-cols-12">
        <div className="md:col-span-6">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5b6165]">
            Pricing
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Priced to your call volume. Quoted directly.
          </h2>
          <p className="mt-4 text-base leading-relaxed text-[#5b6165]">
            Tell us roughly how many calls your business gets in a month and
            where you operate. We&apos;ll tell you what it costs and whether it
            makes sense for you — and if it doesn&apos;t, we&apos;ll say that too.
          </p>
          <a
            href={CONTACT}
            className="mt-8 inline-block rounded-lg px-6 py-3 text-base font-semibold text-white"
            style={{ backgroundColor: ACCENT }}
          >
            Tell us your call volume
          </a>
        </div>

        <div className="md:col-span-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-[#5b6165]">
            What every setup includes
          </p>
          <ul className="divide-y divide-[#e6e6e4] rounded-xl border border-[#e6e6e4] bg-white">
            {included.map((p) => (
              <li key={p} className="flex items-start gap-3 px-6 py-4 text-sm">
                <span className="mt-0.5 font-bold" style={{ color: ACCENT }}>
                  ✓
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function Faq() {
  const faqs = [
    {
      q: "Do I have to change my phone number?",
      a: "No. Your existing business number stays yours. We add a second line that the AI answers, so you can always tell which calls came through it.",
    },
    {
      q: "Does it sound like a robot?",
      a: "It uses a natural-sounding voice and keeps its sentences short, because it was built for the phone rather than for a chat window.",
    },
    {
      q: "What happens if it doesn't understand the caller?",
      a: "It takes a number and flags the call for you. It does not guess, and it does not quote a price it isn't sure about.",
    },
    {
      q: "What if the job is outside my trade or my area?",
      a: "It tells the caller you don't do that, and offers a referral. Those calls still land in your dashboard so you can see what you're turning away.",
    },
    {
      q: "Does it tell callers it's an AI?",
      a: "Not unless they ask — if a caller asks, it says it's an AI helper for your business. Some states require disclosure up front, so tell us where you operate and we'll configure it to match.",
    },
    {
      q: "Can I listen to the calls?",
      a: "Yes. Every call has a transcript, and recordings are kept where the carrier provides one.",
    },
    {
      q: "Who owns the customer?",
      a: "You do. Callers hear your business name, your prices and your policies. We don't resell your leads or your call data.",
    },
  ];

  return (
    <section id="faq" className="border-t border-[#e6e6e4] bg-white">
      <div className="mx-auto max-w-3xl px-5 py-20">
        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5b6165]">
          FAQ
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
          Straight answers.
        </h2>

        <div className="mt-10 divide-y divide-[#e6e6e4]">
          {faqs.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold">
                {f.q}
                <span className="text-[#8a9094] transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-[#5b6165]">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="bg-[#14181a] text-white">
      <div className="mx-auto max-w-4xl px-5 py-20 text-center">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Stop finding out about jobs a week late.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-white/60">
          Tell us how many calls you take in a month and where you operate.
          We&apos;ll tell you what it costs and whether it makes sense for you.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-4">
          <a
            href={CONTACT}
            className="rounded-lg px-6 py-3 text-base font-semibold text-white"
            style={{ backgroundColor: ACCENT }}
          >
            Get a quote
          </a>
          <Link
            href="/preview"
            className="rounded-lg border border-white/30 px-6 py-3 text-base font-semibold text-white hover:bg-white/10"
          >
            See a sample dashboard
          </Link>
        </div>
      </div>
    </section>
  );
}

function MarketingFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#14181a] text-white/50">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-10 text-xs sm:flex-row sm:items-center sm:justify-between">
        <p>HandyLine AI — an AI phone receptionist for home services contractors.</p>
        <div className="flex items-center gap-5">
          <Link href="/login" className="hover:text-white">
            Customer sign-in
          </Link>
          <a href={CONTACT} className="hover:text-white">
            Contact
          </a>
        </div>
      </div>
    </footer>
  );
}
