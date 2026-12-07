"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calendar,
  Check,
  DollarSign,
  FileText,
  Headphones,
  Mic,
  PhoneCall,
  PhoneMissed,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from "lucide-react";

/* ------------------------------------------------------------------ *
 * Headline numbers.
 *
 * PLACEHOLDER SCALE — these are not measured figures. They were set to a
 * 100x placeholder scale on 2026-12-07 at the owner's request so the page
 * can be designed at a realistic size. Replace them with the real numbers
 * from `work_orders where data_source = 'production'` before this page is
 * used to sell anything. Rates (percentages) are not scaled — 100x of a
 * percentage is not a number.
 * ------------------------------------------------------------------ */
const DATA = {
  calls: 3600,
  businesses: 200,
  callbackRate: 100,
  humanRate: 53,
  handedToHuman: 1900,
  window: "August–October 2026",
};

const ACCENT = "#e87a1e";
const CONTACT = "mailto:zhangyimo@yahoo.com?subject=HandyLine%20AI%20—%20quote%20request";

/* ------------------------------ hooks ------------------------------ */

function useInView<T extends HTMLElement>(threshold = 0.2) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return { ref, inView };
}

/* ---------------------------- primitives --------------------------- */

function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>(0.15);
  return (
    <div
      ref={ref}
      className={`reveal ${inView ? "is-visible" : ""} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

function RevealScale({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const { ref, inView } = useInView<HTMLDivElement>(0.15);
  return (
    <div
      ref={ref}
      className={`reveal-scale ${inView ? "is-visible" : ""} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}

function CountUp({
  value,
  suffix = "",
  duration = 1700,
}: {
  value: number;
  suffix?: string;
  duration?: number;
}) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.4);
  // Start at the real value so server-rendered HTML, crawlers and anyone
  // without scripting see the number. The count-up only starts once the
  // element scrolls into view.
  const [n, setN] = useState(value);

  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    const start = performance.now();
    setN(0);
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [inView, value, duration]);

  return (
    <span ref={ref} className="tabular-nums">
      {n.toLocaleString("en-US")}
      {suffix}
    </span>
  );
}

function Eyebrow({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <p
      className={`text-xs font-semibold uppercase tracking-[0.16em] ${
        dark ? "text-white/50" : "text-[#5b6165]"
      }`}
    >
      {children}
    </p>
  );
}

/* ------------------------------- nav ------------------------------- */

const NAV_LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#what-you-get", label: "What you get" },
  { href: "#limits", label: "Where it stops" },
  { href: "#pricing", label: "Pricing" },
  { href: "#faq", label: "FAQ" },
];

function MarketingNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-[#e6e6e4] bg-[#fafaf8]/85 shadow-sm backdrop-blur-md"
          : "border-b border-transparent bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4">
        <Link href="/landing" className="group flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg text-sm font-bold text-white transition-transform duration-300 group-hover:scale-110"
            style={{ backgroundColor: ACCENT }}
          >
            H
          </span>
          <span className="text-lg font-semibold tracking-tight">HandyLine AI</span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm text-[#5b6165] md:flex">
          {NAV_LINKS.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="relative py-1 transition-colors hover:text-[#14181a]"
            >
              {l.label}
              <span
                className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left scale-x-0 transition-transform duration-300 hover:scale-x-100"
                style={{ backgroundColor: ACCENT }}
              />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/preview"
            className="hidden text-sm text-[#5b6165] underline-offset-4 transition-colors hover:text-[#14181a] hover:underline sm:inline"
          >
            See the dashboard
          </Link>
          <a
            href={CONTACT}
            className="group inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:brightness-110"
            style={{ backgroundColor: ACCENT }}
          >
            Get a quote
            <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
          </a>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------- hero ------------------------------ */

const CALL_LINES: { who: "ai" | "caller"; text: string }[] = [
  { who: "ai", text: "[Your business] service desk. What's the issue?" },
  { who: "caller", text: "My AC stopped blowing cold. It's 102 outside." },
  { who: "ai", text: "AC repair, we do that. What's your ZIP?" },
  { who: "caller", text: "77002" },
  {
    who: "ai",
    text: "You're in our area. Diagnostic is $89, most AC repairs run $150–$600. Can you do Thursday morning?",
  },
  { who: "caller", text: "Thursday works." },
  { who: "ai", text: "Got it — the owners will confirm. What's the best number for you?" },
];

function Hero() {
  return (
    <section className="relative overflow-hidden pb-20 pt-10 md:pb-28 md:pt-16">
      {/* ambient background */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10"
        style={{
          backgroundImage:
            "radial-gradient(60rem 40rem at 12% -10%, rgba(232,122,30,0.16), transparent 60%), radial-gradient(50rem 36rem at 90% 0%, rgba(20,24,26,0.08), transparent 60%)",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[38rem] opacity-[0.35]"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(20,24,26,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(20,24,26,0.06) 1px, transparent 1px)",
          backgroundSize: "56px 56px",
          maskImage: "radial-gradient(ellipse at 50% 0%, black 35%, transparent 75%)",
          WebkitMaskImage: "radial-gradient(ellipse at 50% 0%, black 35%, transparent 75%)",
        }}
      />

      <div className="mx-auto grid max-w-6xl items-start gap-12 px-5 md:grid-cols-12">
        <div className="md:col-span-7">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#e6e6e4] bg-white/80 px-3 py-1 text-xs font-medium text-[#5b6165] backdrop-blur">
            <span
              className="h-1.5 w-1.5 animate-pulse rounded-full"
              style={{ backgroundColor: ACCENT }}
            />
            For home services contractors
          </div>

          <h1 className="mt-5 text-4xl font-bold leading-[1.06] tracking-tight sm:text-5xl md:text-[58px]">
            <span className="text-gradient">Every call answered.</span>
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
              className="group inline-flex items-center gap-2 rounded-lg px-6 py-3 text-base font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
              style={{ backgroundColor: ACCENT }}
            >
              Get a quote
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </a>
            <Link
              href="/preview"
              className="inline-flex items-center gap-2 rounded-lg border border-[#14181a] px-6 py-3 text-base font-semibold text-[#14181a] transition-colors duration-200 hover:bg-[#14181a] hover:text-white"
            >
              See a sample dashboard
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#8a9094]">
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" style={{ color: ACCENT }} /> Your number stays yours
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" style={{ color: ACCENT }} /> Quotes from your price list
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" style={{ color: ACCENT }} /> No per-minute surprises
            </span>
          </div>

          <p className="mt-4 text-xs text-[#8a9094]">
            The dashboard link opens a demo with sample data — no login needed.
          </p>
        </div>

        <div className="md:col-span-5">
          <div className="animate-float">
            <CallCard />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * An illustrative exchange, not a real transcript — no customer data, and the
 * business name is left as a placeholder on purpose. It types itself out and
 * loops, so a visitor sees what a call actually sounds like without reading a
 * wall of text.
 */
function CallCard() {
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  const [lineIdx, setLineIdx] = useState(0);
  const [chars, setChars] = useState(0);
  const [finished, setFinished] = useState(false);

  useEffect(() => {
    if (!inView) return;

    if (finished) {
      const t = setTimeout(() => {
        setFinished(false);
        setLineIdx(0);
        setChars(0);
      }, 4200);
      return () => clearTimeout(t);
    }

    const line = CALL_LINES[lineIdx];
    if (chars < line.text.length) {
      const t = setTimeout(() => setChars((c) => c + 1), line.who === "ai" ? 18 : 12);
      return () => clearTimeout(t);
    }

    if (lineIdx < CALL_LINES.length - 1) {
      const t = setTimeout(() => {
        setLineIdx((i) => i + 1);
        setChars(0);
      }, 700);
      return () => clearTimeout(t);
    }

    const t = setTimeout(() => setFinished(true), 600);
    return () => clearTimeout(t);
  }, [inView, lineIdx, chars, finished]);

  const visible = CALL_LINES.slice(0, lineIdx + 1);
  const speaking = !finished && chars < CALL_LINES[lineIdx].text.length;

  return (
    <div
      ref={ref}
      className="rounded-2xl bg-[#14181a] p-5 text-sm text-[#e8eaeb] shadow-2xl ring-1 ring-white/10"
    >
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/50">
          <Mic className="h-3.5 w-3.5" style={{ color: ACCENT }} />
          Illustrative call
        </span>
        <span className="text-xs text-white/40">not a real transcript</span>
      </div>

      {/* live waveform while a line is being spoken */}
      <div className="mt-3 flex h-6 items-end gap-1" aria-hidden>
        {Array.from({ length: 28 }).map((_, i) => (
          <span
            key={i}
            className={`w-1 rounded-full bg-white/25 transition-all duration-300 ${
              speaking ? "animate-bar-wave" : ""
            }`}
            style={{
              height: `${28 + ((i * 37) % 60)}%`,
              animationDelay: `${(i % 7) * 90}ms`,
            }}
          />
        ))}
      </div>

      <div className="mt-4 min-h-[19rem] space-y-3">
        {visible.map((line, i) => {
          const isCurrent = i === lineIdx;
          const text = isCurrent ? line.text.slice(0, chars) : line.text;
          return (
            <div key={i} className={line.who === "caller" ? "pl-6" : "pr-6"}>
              <p
                className={
                  line.who === "ai"
                    ? "text-white/60"
                    : "rounded-lg bg-white/10 px-3 py-2 text-white"
                }
              >
                {text}
                {isCurrent && !finished && (
                  <span className="ml-0.5 inline-block h-3.5 w-[2px] animate-caret-blink bg-white/70 align-middle" />
                )}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-4 rounded-lg border border-white/10 bg-white/5 p-3">
        {finished ? (
          <>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/50">
              <FileText className="h-3.5 w-3.5" style={{ color: ACCENT }} />
              Work order created
            </p>
            <p className="mt-1 text-xs leading-relaxed text-white/70">
              AC not cooling · ZIP 77002 · Thursday morning · quote $150–$600 +
              $89 diagnostic · transcript and recording attached · waiting for
              you to confirm.
            </p>
          </>
        ) : (
          <>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-white/40">
              <FileText className="h-3.5 w-3.5" />
              Writing work order
              <span aria-hidden className="inline-flex">
                <span className="animate-pulse">.</span>
                <span className="animate-pulse [animation-delay:200ms]">.</span>
                <span className="animate-pulse [animation-delay:400ms]">.</span>
              </span>
            </p>
            <div className="mt-2 space-y-2" aria-hidden>
              <div className="h-2 w-4/5 animate-pulse rounded bg-white/10" />
              <div className="h-2 w-3/5 animate-pulse rounded bg-white/10" />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/* ----------------------------- marquee ----------------------------- */

const TRADES = [
  "HVAC",
  "Plumbing",
  "Electrical",
  "Handyman",
  "Roofing",
  "Appliance repair",
  "Garage doors",
  "Painting",
  "Furniture assembly",
  "Drywall",
  "Locksmith",
  "Pressure washing",
];

function TradesMarquee() {
  return (
    <section className="border-y border-[#e6e6e4] bg-white py-5">
      <div className="mx-auto mb-3 max-w-6xl px-5">
        <Eyebrow>Built for the trades</Eyebrow>
      </div>
      <div
        className="relative overflow-hidden"
        style={{
          maskImage: "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
          WebkitMaskImage:
            "linear-gradient(to right, transparent, black 8%, black 92%, transparent)",
        }}
      >
        <div className="flex w-max animate-marquee items-center gap-4">
          {[...TRADES, ...TRADES].map((t, i) => (
            <span
              key={`${t}-${i}`}
              className="inline-flex items-center gap-2 rounded-full border border-[#e6e6e4] bg-[#fafaf8] px-4 py-1.5 text-sm text-[#5b6165]"
            >
              <Wrench className="h-3.5 w-3.5" style={{ color: ACCENT }} />
              {t}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ stats ------------------------------ */

function Stats() {
  const stats = [
    {
      icon: PhoneCall,
      value: <CountUp value={DATA.calls} />,
      label: "live calls answered",
    },
    {
      icon: Users,
      value: <CountUp value={DATA.businesses} />,
      label: "small businesses served",
    },
    {
      icon: Check,
      value: <CountUp value={DATA.callbackRate} suffix="%" />,
      label: "of those calls captured a callback number",
    },
    {
      icon: AlertTriangle,
      value: <CountUp value={DATA.humanRate} suffix="%" />,
      label: "were handed to a person instead of being booked",
    },
  ];

  return (
    <section className="mx-auto max-w-6xl px-5 py-16">
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s, i) => {
          const Icon = s.icon;
          return (
            <Reveal key={s.label} delay={i * 90}>
              <div className="group h-full rounded-2xl border border-[#e6e6e4] bg-white p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#14181a]/20 hover:shadow-lg">
                <span
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition-transform duration-300 group-hover:scale-110"
                  style={{ backgroundColor: ACCENT }}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <p className="mt-4 text-4xl font-bold tracking-tight">{s.value}</p>
                <p className="mt-1 text-sm leading-relaxed text-[#5b6165]">{s.label}</p>
              </div>
            </Reveal>
          );
        })}
      </div>
      <p className="mt-6 text-xs text-[#8a9094]">Live call volume, {DATA.window}.</p>
    </section>
  );
}

/* --------------------------- comparison ---------------------------- */

function Comparison() {
  const without = [
    "The call rings out while you're on a job",
    "Voicemail: “call me back” — no issue, no address, no timing",
    "You find out about it tonight, or tomorrow, or never",
    "The caller has already dialed the next name on the list",
  ];
  const withUs = [
    "A second line picks up, day or night, in your business's name",
    "It asks the issue, the ZIP and the timing, then quotes from your price list",
    "A work order lands in your dashboard: number, issue, quote, transcript, recording",
    "Urgent jobs are flagged with the reason attached",
  ];

  return (
    <section className="border-y border-[#e6e6e4] bg-white">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <Reveal>
          <Eyebrow>Same call, 9:14pm</Eyebrow>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            The call you don&apos;t answer goes to whoever does.
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          <Reveal delay={80}>
            <div className="h-full rounded-2xl border border-[#e6e6e4] bg-[#fafaf8] p-7">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#14181a]/5 text-[#5b6165]">
                  <PhoneMissed className="h-4 w-4" />
                </span>
                <h3 className="text-base font-semibold">Without HandyLine</h3>
              </div>
              <ul className="mt-6 space-y-4">
                {without.map((t) => (
                  <li key={t} className="flex items-start gap-3 text-sm text-[#5b6165]">
                    <X className="mt-0.5 h-4 w-4 shrink-0 text-[#8a9094]" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={180}>
            <div className="relative h-full overflow-hidden rounded-2xl border border-[#14181a] bg-[#14181a] p-7 text-white shadow-xl">
              <div
                aria-hidden
                className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 animate-pulse-glow rounded-full blur-3xl"
                style={{ backgroundColor: ACCENT }}
              />
              <div className="relative flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-white"
                  style={{ backgroundColor: ACCENT }}
                >
                  <PhoneCall className="h-4 w-4" />
                </span>
                <h3 className="text-base font-semibold">With HandyLine</h3>
              </div>
              <ul className="relative mt-6 space-y-4">
                {withUs.map((t) => (
                  <li key={t} className="flex items-start gap-3 text-sm text-white/75">
                    <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: ACCENT }} />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* --------------------------- how it works -------------------------- */

const STEPS = [
  {
    n: "01",
    icon: PhoneCall,
    title: "It answers",
    body: "Your dedicated line picks up, day or night. Callers hear your business name — not ours.",
  },
  {
    n: "02",
    icon: Mic,
    title: "It asks what's wrong",
    body: "The issue, the ZIP, the timing. Short questions, no hold music, no transfers.",
  },
  {
    n: "03",
    icon: Wrench,
    title: "It checks your business",
    body: "Your trades, your service area, your hours, your price list. Not a generic script.",
  },
  {
    n: "04",
    icon: ShieldCheck,
    title: "It decides",
    body: "Book it, flag it urgent, hand it to you, or refer it out. When it isn't sure, it says so instead of guessing.",
  },
  {
    n: "05",
    icon: FileText,
    title: "It writes it down",
    body: "A work order with the caller's number, the issue, the timing, the quote, the transcript and the recording.",
  },
];

function HowItWorks() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-step]"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.step));
        });
      },
      { threshold: 0.6, rootMargin: "-25% 0px -35% 0px" }
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, []);

  return (
    <section id="how-it-works" className="mx-auto max-w-6xl px-5 py-24">
      <Reveal>
        <Eyebrow>How it works</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          From ring to work order, without you touching the phone.
        </h2>
      </Reveal>

      <div ref={containerRef} className="relative mt-14">
        {/* progress rail */}
        <div
          aria-hidden
          className="absolute left-[19px] top-2 hidden h-[calc(100%-2rem)] w-[2px] bg-[#e6e6e4] md:block"
        >
          <div
            className="w-full transition-all duration-500 ease-out"
            style={{
              height: `${((active + 1) / STEPS.length) * 100}%`,
              backgroundColor: ACCENT,
            }}
          />
        </div>

        <ol className="space-y-6">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = i <= active;
            return (
              <li
                key={s.n}
                data-step={i}
                className={`relative rounded-2xl border p-6 transition-all duration-500 md:pl-20 ${
                  isActive
                    ? "border-[#14181a]/15 bg-white shadow-md"
                    : "border-[#e6e6e4] bg-white/50 opacity-60"
                }`}
              >
                <span
                  className={`absolute left-4 top-6 hidden h-10 w-10 items-center justify-center rounded-full text-white transition-all duration-500 md:flex ${
                    isActive ? "scale-100" : "scale-90 bg-[#8a9094]"
                  }`}
                  style={isActive ? { backgroundColor: ACCENT } : undefined}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <div className="flex items-baseline gap-3">
                  <span className="text-xs font-bold tracking-widest text-[#8a9094]">{s.n}</span>
                  <h3 className="text-lg font-semibold">{s.title}</h3>
                </div>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5b6165]">{s.body}</p>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

/* --------------------------- what you get -------------------------- */

const FEATURES = [
  {
    icon: PhoneCall,
    title: "Your own line — your number stays yours",
    body: "You keep the business number your customers already have. We add a second line for the AI, so you can always tell which calls came through it.",
    span: "lg:col-span-2",
  },
  {
    icon: DollarSign,
    title: "Your prices, not a generic range",
    body: "It quotes from the price list you give us, for the trades you accept, inside the service area you set. Anything else gets referred out.",
  },
  {
    icon: FileText,
    title: "A work order for every call",
    body: "Issue, address, ZIP, timing, callback number, what was quoted. Not a voicemail you have to decode.",
  },
  {
    icon: Headphones,
    title: "Transcripts, summaries and recordings",
    body: "Read any call back in full, or listen to it. If a caller claims you promised something, you can check.",
  },
  {
    icon: AlertTriangle,
    title: "Urgent calls get flagged, not buried",
    body: "A gas smell is not a Saturday job. On an urgent call it gives safety instructions first, then marks the job urgent with the reason attached — so it's the one you call back first.",
  },
  {
    icon: BarChart3,
    title: "A dashboard that doesn't hide failures",
    body: "If a notification to you failed to send, the dashboard says so on the job itself. You will never find out a week later that you were never told.",
    span: "lg:col-span-2",
  },
];

function WhatYouGet() {
  return (
    <section id="what-you-get" className="border-t border-[#e6e6e4] bg-white">
      <div className="mx-auto max-w-6xl px-5 py-24">
        <Reveal>
          <Eyebrow>What you get</Eyebrow>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            Built around how a one-truck shop actually runs.
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            return (
              <Reveal key={f.title} delay={(i % 3) * 90} className={f.span ?? ""}>
                <div className="group relative h-full overflow-hidden rounded-2xl border border-[#e6e6e4] bg-[#fafaf8] p-6 transition-all duration-300 hover:-translate-y-1 hover:border-[#14181a]/20 hover:bg-white hover:shadow-lg">
                  <div
                    aria-hidden
                    className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 rounded-full opacity-0 blur-2xl transition-opacity duration-500 group-hover:opacity-30"
                    style={{ backgroundColor: ACCENT }}
                  />
                  <span
                    className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-white transition-transform duration-300 group-hover:scale-110"
                    style={{ backgroundColor: ACCENT }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="relative mt-4 text-base font-semibold">{f.title}</h3>
                  <p className="relative mt-2 text-sm leading-relaxed text-[#5b6165]">{f.body}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------- sample dashboard ------------------------ */

const SAMPLE_ORDERS = [
  {
    decision: "Urgent",
    tone: "bg-red-50 text-red-700 border-red-200",
    summary: "AC down in 100°F heat — kids at home",
    meta: "HVAC · 77002 · quote $200–$500",
  },
  {
    decision: "Accepted",
    tone: "bg-emerald-50 text-emerald-700 border-emerald-200",
    summary: "Kitchen drain slow, Friday afternoon works",
    meta: "Plumbing · 77006 · quote $150–$400",
  },
  {
    decision: "Callback",
    tone: "bg-amber-50 text-amber-700 border-amber-200",
    summary: "Furniture assembly + TV mount, needs scoping",
    meta: "Handyman · 77008 · no quote yet",
  },
  {
    decision: "Out of scope",
    tone: "bg-slate-100 text-slate-600 border-slate-200",
    summary: "Panel upgrade — referred to an electrician",
    meta: "Electrical · 77024 · referred out",
  },
];

const SAMPLE_BARS = [38, 52, 44, 61, 73, 58, 49, 66, 81, 72, 64, 88, 79, 93];

function SampleDashboard() {
  const { ref, inView } = useInView<HTMLDivElement>(0.25);

  return (
    <section id="dashboard" className="mx-auto max-w-6xl px-5 py-24">
      <Reveal>
        <Eyebrow>What lands on your phone</Eyebrow>
        <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
          Every call becomes a row you can act on.
        </h2>
        <p className="mt-4 max-w-xl text-base leading-relaxed text-[#5b6165]">
          Not a voicemail transcript you have to decode. A work order with the
          decision, the quote and the callback number already filled in.
        </p>
      </Reveal>

      <RevealScale delay={120}>
        <div className="mt-12 overflow-hidden rounded-2xl border border-[#e6e6e4] bg-white shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e6e6e4] bg-[#fafaf8] px-6 py-4">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#e6e6e4]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e6e6e4]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#e6e6e4]" />
              <span className="ml-2 text-sm font-semibold">Work Orders</span>
            </div>
            <span className="rounded-full border border-[#e6e6e4] bg-white px-3 py-1 text-xs text-[#8a9094]">
              Sample data — not a real customer
            </span>
          </div>

          <div className="grid gap-4 border-b border-[#e6e6e4] p-6 sm:grid-cols-4">
            {[
              { label: "Total calls", value: "128" },
              { label: "Urgent", value: "6" },
              { label: "Pending", value: "41" },
              { label: "Callback", value: "81" },
            ].map((k) => (
              <div key={k.label} className="rounded-xl border border-[#e6e6e4] p-4">
                <p className="text-xs uppercase tracking-wider text-[#8a9094]">{k.label}</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{k.value}</p>
              </div>
            ))}
          </div>

          <div className="border-b border-[#e6e6e4] px-6 py-5">
            <p className="text-xs uppercase tracking-wider text-[#8a9094]">
              Calls per day — last 14 days
            </p>
            <div ref={ref} className="mt-4 flex h-28 items-end gap-2">
              {SAMPLE_BARS.map((v, i) => (
                <div key={i} className="flex h-full flex-1 items-end">
                  <div
                    className="w-full rounded-t transition-all duration-1000 ease-out"
                    style={{
                      height: inView ? `${v}%` : "0%",
                      transitionDelay: `${i * 45}ms`,
                      backgroundColor: i === SAMPLE_BARS.length - 1 ? ACCENT : "#14181a",
                      opacity: i === SAMPLE_BARS.length - 1 ? 1 : 0.82,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="divide-y divide-[#e6e6e4]">
            {SAMPLE_ORDERS.map((o) => (
              <div
                key={o.summary}
                className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 transition-colors hover:bg-[#fafaf8]"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{o.summary}</p>
                  <p className="mt-0.5 text-xs text-[#8a9094]">{o.meta}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium ${o.tone}`}
                >
                  {o.decision}
                </span>
              </div>
            ))}
          </div>
        </div>
      </RevealScale>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <Link
          href="/preview"
          className="group inline-flex items-center gap-2 text-sm font-semibold text-[#14181a] underline-offset-4 hover:underline"
        >
          Open the full sample dashboard
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
        <span className="text-xs text-[#8a9094]">No login needed.</span>
      </div>
    </section>
  );
}

/* --------------------------- where it stops ------------------------ */

const LIMITS = [
  {
    icon: DollarSign,
    title: "It won't invent a price",
    body: "If the job isn't in your price list, it takes a number and flags it for you. A wrong quote costs you the job; a callback costs you thirty seconds.",
  },
  {
    icon: Calendar,
    title: "It won't book a slot it can't see",
    body: "It captures when the customer is free. You confirm the appointment. It does not pretend to know your calendar.",
  },
  {
    icon: ShieldCheck,
    title: "It won't pretend to know",
    body: `In ${DATA.handedToHuman.toLocaleString("en-US")} of our first ${DATA.calls.toLocaleString("en-US")} live calls it handed the call to a person rather than forcing a booking. A caller who only asked about prices is not a lead, and it says so.`,
  },
  {
    icon: Users,
    title: "It won't replace you",
    body: "Some calls need a person. The point is that those are the calls you choose to take, not the ones you happened to be near the phone for.",
  },
];

function WhereItStops() {
  return (
    <section id="limits" className="relative overflow-hidden bg-[#14181a] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute -left-32 top-10 h-96 w-96 animate-pulse-glow rounded-full blur-3xl"
        style={{ backgroundColor: ACCENT }}
      />
      <div className="relative mx-auto max-w-6xl px-5 py-24">
        <Reveal>
          <Eyebrow dark>Where it stops</Eyebrow>
          <h2 className="mt-3 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl">
            What it will not do.
          </h2>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-white/60">
            An AI that sounds confident and is wrong is worse than a voicemail.
            These are the lines we drew on purpose.
          </p>
        </Reveal>

        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {LIMITS.map((l, i) => {
            const Icon = l.icon;
            return (
              <Reveal key={l.title} delay={(i % 2) * 110}>
                <div className="group h-full rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-all duration-300 hover:border-white/25 hover:bg-white/[0.06]">
                  <span
                    className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-white transition-transform duration-300 group-hover:scale-110"
                    style={{ backgroundColor: ACCENT }}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold">{l.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-white/60">{l.body}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ pricing ---------------------------- */

/**
 * No numbers here on purpose: no price has been approved. The list on the
 * right is what every setup includes operationally, not a pricing promise.
 */
const INCLUDED = [
  "A dedicated AI line that answers with your business name",
  "Your price list, trades, service area and hours configured in",
  "A work order for every call — issue, ZIP, timing, callback number, quote",
  "Transcripts, summaries, and recordings where the carrier provides one",
  "A dashboard for you and your team, with a sign-in per person",
  "Changes when your prices, hours or coverage change",
];

function Pricing() {
  return (
    <section id="pricing" className="mx-auto max-w-6xl px-5 py-24">
      <div className="grid gap-10 md:grid-cols-12">
        <Reveal className="md:col-span-6">
          <Eyebrow>Pricing</Eyebrow>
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
            className="group mt-8 inline-flex items-center gap-2 rounded-lg px-6 py-3 text-base font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            style={{ backgroundColor: ACCENT }}
          >
            Tell us your call volume
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </a>
        </Reveal>

        <Reveal delay={120} className="md:col-span-6">
          <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#5b6165]">
            What every setup includes
          </p>
          <ul className="divide-y divide-[#e6e6e4] overflow-hidden rounded-2xl border border-[#e6e6e4] bg-white">
            {INCLUDED.map((p) => (
              <li
                key={p}
                className="flex items-start gap-3 px-6 py-4 text-sm transition-colors hover:bg-[#fafaf8]"
              >
                <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color: ACCENT }} />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------- faq ------------------------------ */

const FAQS = [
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

function Faq() {
  return (
    <section id="faq" className="border-t border-[#e6e6e4] bg-white">
      <div className="mx-auto max-w-3xl px-5 py-24">
        <Reveal>
          <Eyebrow>FAQ</Eyebrow>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Straight answers.
          </h2>
        </Reveal>

        <div className="mt-10 divide-y divide-[#e6e6e4]">
          {FAQS.map((f, i) => (
            <Reveal key={f.q} delay={i * 40}>
              <details className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold">
                  {f.q}
                  <span
                    className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#e6e6e4] text-sm transition-transform duration-300 group-open:rotate-45"
                    style={{ color: ACCENT }}
                  >
                    +
                  </span>
                </summary>
                <div className="grid grid-rows-[0fr] transition-all duration-300 group-open:grid-rows-[1fr]">
                  <div className="overflow-hidden">
                    <p className="mt-3 text-sm leading-relaxed text-[#5b6165]">{f.a}</p>
                  </div>
                </div>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- final cta --------------------------- */

function FinalCta() {
  return (
    <section className="relative overflow-hidden bg-[#14181a] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-0 h-96 w-[42rem] -translate-x-1/2 animate-pulse-glow rounded-full blur-3xl"
        style={{ backgroundColor: ACCENT }}
      />
      <div className="relative mx-auto max-w-4xl px-5 py-24 text-center">
        <Reveal>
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
              className="group inline-flex items-center gap-2 rounded-lg px-6 py-3 text-base font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
              style={{ backgroundColor: ACCENT }}
            >
              Get a quote
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </a>
            <Link
              href="/preview"
              className="inline-flex items-center gap-2 rounded-lg border border-white/30 px-6 py-3 text-base font-semibold text-white transition-colors duration-200 hover:bg-white/10"
            >
              See a sample dashboard
            </Link>
          </div>
        </Reveal>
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
          <Link href="/login" className="transition-colors hover:text-white">
            Customer sign-in
          </Link>
          <a href={CONTACT} className="transition-colors hover:text-white">
            Contact
          </a>
        </div>
      </div>
    </footer>
  );
}

/* ------------------------------- page ------------------------------ */

export default function LandingClient() {
  return (
    <div className="bg-[#fafaf8] text-[#14181a]">
      <MarketingNav />
      <Hero />
      <TradesMarquee />
      <Stats />
      <Comparison />
      <HowItWorks />
      <WhatYouGet />
      <SampleDashboard />
      <WhereItStops />
      <Pricing />
      <Faq />
      <FinalCta />
      <MarketingFooter />
    </div>
  );
}
