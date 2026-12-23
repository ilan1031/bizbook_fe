"use client";
// The public BizBooks landing page. Every sign-in / sign-up button goes to the
// app's own pages (/organisation/login and /organisation).
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { LANDING_FAQ } from "./faq";
import s from "./landing.module.css";
import { Icon, LogoMark } from "./Icons";
import {
  FACTS,
  FEATURES,
  FOOTER_COLUMNS,
  HIGHLIGHTS,
  NAV_LINKS,
  SIGN_IN,
  SIGN_UP,
  STEPS,
  TEAM_FEATURES,
} from "./content";

const cx = (...names: (string | false | undefined)[]) => names.filter(Boolean).join(" ");

// Fades sections in as they scroll into view, as the template does. Skipped for
// people who ask for reduced motion.
function useReveal(root: React.RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    const items = Array.from(el.querySelectorAll<HTMLElement>(`.${s.reveal}`));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      items.forEach((i) => i.classList.add(s.shown));
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add(s.shown);
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    items.forEach((i) => io.observe(i));
    return () => io.disconnect();
  }, [root]);
}

// Pill button with the template's hover: the label rolls up and a copy rolls in from below.
function Btn({ href, className, children }: { href: string; className?: string; children: string }) {
  return (
    <Link href={href} className={cx(s.btn, className)}>
      <span className={s.roll}>
        <span>{children}</span>
        <span aria-hidden="true">{children}</span>
      </span>
    </Link>
  );
}

function Logo() {
  return (
    <Link href="/" className={s.logo} aria-label="BizBooks home">
      <LogoMark />
      <span>BizBooks</span>
    </Link>
  );
}

function Nav() {
  const [open, setOpen] = useState(false);
  return (
    <header className={s.navWrap}>
      <nav className={s.nav} aria-label="Main">
        <Logo />
        <ul className={s.navLinks}>
          {NAV_LINKS.map((l) => (
            <li key={l.href}>
              {l.href.startsWith("/") ? <Link href={l.href}>{l.label}</Link> : <a href={l.href}>{l.label}</a>}
            </li>
          ))}
        </ul>
        <div className={s.navActions}>
          <Link href={SIGN_IN} className={s.navSignIn}>
            Sign in
          </Link>
          <Btn href={SIGN_UP} className={cx(s.btnDark)}>Create account</Btn>
          <button
            type="button"
            className={s.menuBtn}
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((o) => !o)}
          >
            <Icon name={open ? "close" : "menu"} size={22} />
          </button>
        </div>
      </nav>
      {open && (
        <div className={s.mobileMenu}>
          {NAV_LINKS.map((l) =>
            l.href.startsWith("/") ? (
              <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </Link>
            ) : (
              <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
                {l.label}
              </a>
            ),
          )}
          <Btn href={SIGN_IN} className={cx(s.btnWhite)}>Sign in</Btn>
          <Btn href={SIGN_UP} className={cx(s.btnDark)}>Create account</Btn>
        </div>
      )}
    </header>
  );
}

// Numbers that count up when the picture scrolls into view, then keep breathing a
// little, so the dashboard looks live. Still numbers for people who ask for less motion.
function useCountUp(target: number, run: boolean) {
  const [value, setValue] = useState(target);
  useEffect(() => {
    if (!run || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return undefined;
    let raf = 0;
    let timer: ReturnType<typeof setTimeout>;
    const ease = (t: number) => 1 - Math.pow(1 - t, 3);
    const tween = (from: number, to: number, ms: number, done?: () => void) => {
      const t0 = performance.now();
      const step = (now: number) => {
        const k = Math.min(1, (now - t0) / ms);
        setValue(Math.round(from + (to - from) * ease(k)));
        if (k < 1) raf = requestAnimationFrame(step);
        else done?.();
      };
      raf = requestAnimationFrame(step);
    };
    const refresh = () => {
      timer = setTimeout(() => tween(Math.round(target * 0.97), target, 1600, refresh), 6000);
    };
    tween(0, target, 1600, refresh);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [target, run]);
  return value;
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function Stat({ icon, target, label, run }: { icon: "invoice" | "bank" | "file"; target: number; label: string; run: boolean }) {
  const value = useCountUp(target, run);
  return (
    <div className={s.appStat}>
      <span className={s.appStatIcon}>
        <Icon name={icon} size={18} />
      </span>
      <span>
        <b>{inr(value)}</b>
        <small>{label}</small>
      </span>
    </div>
  );
}

const GREEN_PATH = "M0 70 C40 60 60 120 100 110 S150 40 190 45 240 10 260 30 290 80 300 70";

// A drawn picture of the BizBooks dashboard (sample figures) in a browser frame.
// It scales with its frame at every width and moves: numbers count up, the cash
// flow line draws itself with a marker riding along it, the status rings breathe
// and the menu highlight steps down the sidebar.
function HeroMock() {
  const side = [
    ["dashboard", "Dashboard"],
    ["invoice", "Sales"],
    ["cart", "Purchases"],
    ["box", "Inventory"],
    ["bank", "Banking"],
    ["people", "Payroll"],
    ["chart", "Reports"],
  ] as const;
  const stats = [
    ["invoice", 482500, "Sales this month"],
    ["bank", 126300, "Receivables due"],
    ["file", 38940, "GST payable"],
  ] as const;

  const root = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [active, setActive] = useState(0);
  const calm = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  useEffect(() => {
    const el = root.current;
    if (!el) return undefined;
    if (!("IntersectionObserver" in window)) {
      setSeen(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!seen || calm) return undefined;
    const id = setInterval(() => setActive((a) => (a + 1) % side.length), 2400);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, calm]);

  return (
    <div className={s.browser} ref={root}>
      <div className={s.browserBar}>
        <span className={s.dots}>
          <i />
          <i />
          <i />
        </span>
        <span className={s.url}>BizBooks · Dashboard</span>
        <span className={s.sample}>Sample data</span>
      </div>
      <div className={cx(s.app, seen && s.drawn)}>
        <aside className={s.appSide}>
          <div className={s.appBrand}>
            <LogoMark size={26} />
            <span>BizBooks</span>
          </div>
          {side.map(([icon, label], i) => (
            <div key={label} className={cx(s.appNav, i === active && s.appNavActive)}>
              <Icon name={icon} size={18} />
              {label}
            </div>
          ))}
        </aside>
        <div className={s.appMain}>
          <div className={s.appStats}>
            {stats.map(([icon, target, label]) => (
              <Stat key={label} icon={icon} target={target} label={label} run={seen} />
            ))}
          </div>
          <div className={s.appCharts}>
            <div className={s.appCard}>
              <p className={s.appCardTitle}>Invoices by status</p>
              <div className={s.rings}>
                <span className={s.ring1}>Draft</span>
                <span className={s.ring2}>Sent</span>
                <span className={s.ring3}>Due</span>
                <span className={s.ring4}>Paid</span>
              </div>
            </div>
            <div className={s.appCard}>
              <p className={s.appCardTitle}>Cash flow</p>
              <svg viewBox="0 0 300 140" className={s.lineChart} aria-hidden="true">
                <line x1="0" y1="45" x2="300" y2="45" className={s.gridLine} />
                <path
                  pathLength={1}
                  d="M0 90 C30 20 60 10 90 60 S140 130 170 80 220 20 250 60 290 120 300 110"
                  className={s.lineGrey}
                />
                <path pathLength={1} d={GREEN_PATH} className={s.lineGreen} />
                {/* The marker (and its ₹ chip) rides along the green line. */}
                <g transform={calm || !seen ? "translate(190 45)" : undefined}>
                  {!calm && seen && <animateMotion dur="9s" repeatCount="indefinite" path={GREEN_PATH} rotate="0" />}
                  <rect x="-24" y="-30" width="48" height="18" rx="9" className={s.chipBox} />
                  <text x="0" y="-17.5" className={s.chipText}>
                    ₹82K
                  </text>
                  <circle r="5" className={s.dot} />
                </g>
              </svg>
              <div className={s.days}>
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StepMock({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className={s.mockCard}>
        <p className={s.mockTitle}>Invoices paid</p>
        <div className={s.donut}>
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="50" className={s.donutTrack} />
            <circle cx="60" cy="60" r="50" className={s.donutValue} />
          </svg>
          <span>
            <b>72%</b>
            <small>This month</small>
          </span>
        </div>
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className={s.mockCard}>
        <p className={s.mockTitle}>GST summary</p>
        <svg viewBox="0 0 300 150" className={s.lineChart} aria-hidden="true">
          <line x1="0" y1="50" x2="300" y2="50" className={s.gridLine} />
          <path d="M0 100 C30 30 60 20 90 70 S140 140 170 90 220 30 250 70 290 130 300 120" className={s.lineGrey} />
          <path d="M0 80 C40 70 60 130 100 120 S150 50 190 50 240 20 260 40 290 90 300 80" className={s.lineGreen} />
          <circle cx="190" cy="50" r="5" className={s.dot} />
        </svg>
        <span className={s.chip} style={{ left: "56%", top: "22%" }}>
          Output GST
        </span>
      </div>
    );
  }
  const bars = [40, 70, 55, 90, 62, 100, 48, 80, 66];
  return (
    <div className={s.mockCard}>
      <p className={s.mockTitle}>Sales this week</p>
      <p className={s.mockBig}>
        ₹2.4L <small>sample figures</small>
      </p>
      <div className={s.bars}>
        {bars.map((h, i) => (
          <span key={i} style={{ height: `${h}%` }} className={i === 5 ? s.barHi : undefined} />
        ))}
      </div>
    </div>
  );
}

function TeamMock({ index }: { index: number }) {
  if (index === 0) {
    const rows = [
      ["Accountant", "Full access", s.tagGreen],
      ["Sales", "Invoices only", s.tagLime],
      ["Store", "Inventory", s.tagGrey],
    ] as const;
    return (
      <div className={s.teamMock}>
        {rows.map(([who, what, tag]) => (
          <div key={who} className={s.teamRow}>
            <span className={s.avatarSm}>{who[0]}</span>
            <span className={s.teamWho}>{who}</span>
            <span className={cx(s.tag, tag)}>{what}</span>
          </div>
        ))}
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className={s.teamMock}>
        <div className={s.portalCard}>
          <p>Your invoices</p>
          <b>INV-0042</b>
          <span className={cx(s.tag, s.tagLime)}>Due in 7 days</span>
        </div>
      </div>
    );
  }
  return (
    <div className={s.teamMock}>
      <div className={s.reportCard}>
        <span className={s.reportIcon}>
          <Icon name="chart" size={18} />
        </span>
        <b>₹16,076</b>
        <svg viewBox="0 0 200 40" aria-hidden="true">
          <path d="M0 30 L20 22 L35 28 L55 12 L75 24 L95 8 L115 26 L135 14 L155 20 L175 6 L200 16" />
        </svg>
        <span className={cx(s.tag, s.tagLime)}>+9.3%</span>
      </div>
    </div>
  );
}

function CustomerPortalMock() {
  return (
    <div className={s.portalPreview}>
      <div className={s.portalPreviewBar}>
        <span className={s.dots} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className={s.portalUrl}>BizBooks · Customer portal</span>
        <span className={s.portalSample}>Sample screen</span>
      </div>
      <div className={s.portalScreen}>
        <div className={s.portalScreenHeader}>
          <span className={s.portalBrand}>
            <LogoMark size={26} />
            <b>BizBooks</b>
          </span>
          <span className={s.portalMember}>
            <Icon name="portal" size={15} />
            <span>Customer portal</span>
          </span>
        </div>
        <div className={s.portalGreeting}>
          <span className={s.portalScreenEyebrow}>OVERVIEW</span>
          <h3>Welcome back</h3>
        </div>
        <div className={s.portalBalance}>
          <span className={s.portalBalanceInfo}>
            <small>Outstanding balance</small>
            <b>₹16,076</b>
          </span>
          <span className={cx(s.tag, s.tagGreen)}>1 invoice due</span>
        </div>
        <div className={s.portalInvoice}>
          <span className={s.portalInvoiceIcon}>
            <Icon name="file" size={19} />
          </span>
          <span className={s.portalInvoiceInfo}>
            <b>Invoice INV-0042</b>
            <small>Due in 7 days</small>
          </span>
          <b className={s.portalInvoiceAmount}>₹16,076</b>
          <Icon name="arrow" size={16} className={s.portalInvoiceArrow} />
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const root = useRef<HTMLDivElement>(null);
  useReveal(root);

  return (
    <div className={s.page} ref={root}>
      <Nav />

      <main>
      {/* Hero */}
      <section className={s.hero}>
        <div className={cx(s.container, s.heroInner)}>
          {/* The template's hero line art, as it is. */}
          <span className={s.heroLines} aria-hidden="true" />
          <h1 className={cx(s.h1, s.reveal)}>
            GST-ready accounting
            <br />
            for your <span className={s.highlight}>MSME</span>
          </h1>
          <p className={cx(s.lead, s.heroLead, s.reveal)}>
            Create GST invoices, track purchases and stock, run payroll and prepare GST returns, all in one place built
            for businesses in India.
          </p>
          <div className={cx(s.heroButtons, s.reveal)}>
            <Btn href={SIGN_UP} className={cx(s.btnLime)}>Create your account</Btn>
            <Btn href={SIGN_IN} className={cx(s.btnWhite)}>Sign in</Btn>
          </div>
          <div className={cx(s.heroMock, s.reveal)}>
            <HeroMock />
          </div>
        </div>
      </section>

      {/* Feature strip (where the template has a logo strip) */}
      <section className={s.strip} aria-label="What BizBooks covers">
        <p className={s.stripTitle}>Built for MSMEs, traders and service firms across India.</p>
        <div className={s.marquee}>
          <div className={s.marqueeTrack}>
            {[...HIGHLIGHTS, ...HIGHLIGHTS].map((h, i) => (
              <span key={`${h.label}-${i}`} className={s.marqueeItem} aria-hidden={i >= HIGHLIGHTS.length}>
                <span className={s.marqueeIcon}>
                  <Icon name={h.icon} size={18} />
                </span>
                {h.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Everything in one place */}
      <section id="features" className={cx(s.section, s.container)}>
        <div className={cx(s.heading, s.reveal)}>
          <h2 className={s.h2}>Everything in one place.</h2>
          <p className={s.sub}>BizBooks keeps sales, purchases, stock, banking, payroll and GST in one set of books.</p>
        </div>
        <div className={s.featureGrid}>
          {FEATURES.map((f) => (
            <article key={f.title} className={cx(s.featureCard, s.reveal)}>
              <span className={s.iconBadge}>
                <Icon name={f.icon} size={20} />
              </span>
              <h3 className={s.h4}>{f.title}</h3>
              <p className={s.body}>{f.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Numbered steps */}
      <section id="how-it-works" className={cx(s.sectionTight, s.container)}>
        <div className={cx(s.heading, s.reveal)}>
          <h2 className={s.h2}>
            Save time on everyday
            <br />
            bookkeeping.
          </h2>
        </div>
        <div className={s.steps}>
          {STEPS.map((st, i) => (
            <div key={st.title} className={cx(s.step, i % 2 === 1 && s.stepFlip)}>
              <div className={s.stepText}>
                <span className={s.stepNum}>{i + 1}</span>
                <h3 className={s.h3}>{st.title}</h3>
                <p className={s.body}>{st.text}</p>
                {st.checks.length > 0 && (
                  <ul className={s.checks}>
                    {st.checks.map((c) => (
                      <li key={c}>
                        <span className={s.checkDot}>
                          <Icon name="check" size={12} />
                        </span>
                        {c}
                      </li>
                    ))}
                  </ul>
                )}
                <Btn href={SIGN_UP} className={cx(s.btnLime, s.stepBtn)}>Get started</Btn>
              </div>
              <div className={s.stepArt}>
                <span className={s.tile1} aria-hidden="true" />
                <span className={s.tile2} aria-hidden="true" />
                <span className={s.tile3} aria-hidden="true" />
                <StepMock index={i} />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Facts band */}
      <section className={cx(s.sectionTight, s.container)}>
        <div className={cx(s.band, s.reveal)}>
          <h2 className={cx(s.h2, s.white)}>Made for how Indian businesses work.</h2>
          <p className={cx(s.sub, s.white)}>The rules you deal with every day are built in.</p>
          <div className={s.factGrid}>
            {FACTS.map((f) => (
              <div key={f.value} className={s.factCard}>
                <h3 className={s.h3}>{f.value}</h3>
                <p className={s.body}>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Customer portal preview */}
      <section className={cx(s.sectionTight, s.container)} aria-label="Customer portal preview">
        <div className={s.quoteRow}>
          <div className={cx(s.quoteArt, s.reveal)}>
            <CustomerPortalMock />
          </div>
          <div className={cx(s.quoteMain, s.reveal)}>
            <span className={s.portalEyebrow}>CUSTOMER PORTAL</span>
            <h2 className={cx(s.h2, s.portalShowcaseTitle)}>Keep customer documents in one place.</h2>
            <p className={cx(s.body, s.portalShowcaseCopy)}>
              Give customers a simple place to review the quotes and invoices you share with them, without searching
              through email attachments.
            </p>
            <ul className={s.portalHighlights}>
              <li>
                <span><Icon name="check" size={13} /></span>
                Quotes and invoices together
              </li>
              <li>
                <span><Icon name="check" size={13} /></span>
                Due dates and invoice status at a glance
              </li>
            </ul>
            <Btn href={SIGN_UP} className={cx(s.btnDark, s.portalShowcaseButton)}>Create account</Btn>
          </div>
        </div>
      </section>

      {/* For teams */}
      <section id="teams" className={cx(s.sectionTight, s.container)}>
        <div className={s.panel}>
          <div className={cx(s.heading, s.reveal)}>
            <h2 className={s.h2}>Built for your whole team.</h2>
            <p className={s.sub}>Bring your accountant, sales and store staff into the same books, safely.</p>
          </div>
          <div className={s.teamGrid}>
            {TEAM_FEATURES.map((f, i) => (
              <article key={f.title} className={cx(s.teamCard, s.reveal)}>
                <TeamMock index={i} />
                <h3 className={s.h5}>{f.title}</h3>
                <p className={s.body}>{f.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Common questions */}
      <section id="faq" className={cx(s.sectionTight, s.container)}>
        <div className={cx(s.heading, s.reveal)}>
          <h2 className={s.h2}>Questions about BizBooks</h2>
        </div>
        <div className={cx(s.faq, s.reveal)}>
          {LANDING_FAQ.map((item) => (
            <details key={item.q}>
              <summary>
                <h3>{item.q}</h3>
              </summary>
              <p className={s.body}>{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Closing call to action (where the template has its newsletter box) */}
      <section className={cx(s.sectionTight, s.container)}>
        <div className={cx(s.band, s.cta, s.reveal)}>
          <h2 className={cx(s.h2, s.white)}>Ready to move your books to BizBooks?</h2>
          <p className={cx(s.sub, s.white, s.ctaText)}>
            Create your organisation in a few minutes, or sign in if your team already uses BizBooks.
          </p>
          <div className={s.ctaPill}>
            <Link href={SIGN_IN} className={s.ctaSignIn}>
              Sign in
            </Link>
            <Btn href={SIGN_UP} className={cx(s.btnDark)}>Create account</Btn>
          </div>
        </div>
      </section>
      </main>

      <footer className={cx(s.footer, s.container)}>
        <div className={s.footerTop}>
          <div className={s.footerAbout}>
            <Logo />
            <p className={s.body}>BizBooks is accounting and business software for MSMEs in India.</p>
          </div>
          <div className={s.footerCols}>
            {FOOTER_COLUMNS.map((col) => (
              <div key={col.title}>
                <p className={s.footerHead}>{col.title}</p>
                <ul>
                  {col.links.map((l) => (
                    <li key={l.label}>
                      {l.href.startsWith("#") ? <a href={l.href}>{l.label}</a> : <Link href={l.href}>{l.label}</Link>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
        <div className={s.footerBottom}>
          <span>© {new Date().getFullYear()} BizBooks. All rights reserved.</span>
          <span>
            Powered by{" "}
            <a href="https://www.abielan.in" target="_blank" rel="noopener noreferrer">
              Abielan Tech
            </a>
            {" · Also by Abielan: "}
            <a href="https://amai.abielan.in" target="_blank" rel="noopener noreferrer">
              Amai events
            </a>
          </span>
          <span>
            <a href="https://www.linkedin.com/company/abielan-technology" target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
            {" · "}
            <a href="https://www.instagram.com/abielantech" target="_blank" rel="noopener noreferrer">
              Instagram
            </a>
          </span>
        </div>
        <p className={s.wordmark} aria-hidden="true">
          BizBooks
        </p>
      </footer>
    </div>
  );
}
