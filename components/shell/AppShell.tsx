"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef } from "react";
import { LayoutDashboard, BookOpen, CalendarDays, Brain, FlaskConical, Users, Settings, Menu, ScanLine, X } from "lucide-react";
import { Wordmark } from "@/components/brand/Logo";
import { useLang } from "@/components/providers/LangProvider";

type NavItem = { href: string; en: string; hi: string; icon: typeof LayoutDashboard; exact?: boolean };

const NAV: NavItem[] = [
  { href: "/app", en: "Today", hi: "आज", icon: LayoutDashboard, exact: true },
  { href: "/app/subjects", en: "Subjects", hi: "विषय", icon: BookOpen },
  { href: "/app/planner", en: "Planner", hi: "योजना", icon: CalendarDays },
  { href: "/app/memory", en: "Memory", hi: "याददाश्त", icon: Brain },
  { href: "/app/xray", en: "Mistake X-ray", hi: "गलती एक्स-रे", icon: ScanLine },
  { href: "/app/class", en: "Class", hi: "कक्षा", icon: Users },
  { href: "/app/pilot", en: "Pilot study", hi: "पायलट अध्ययन", icon: FlaskConical },
  { href: "/app/settings", en: "Settings", hi: "सेटिंग्स", icon: Settings },
];
const TOP = NAV.slice(0, 5);
const REST = NAV.slice(5);
const DOCK = NAV.slice(0, 4);

function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/");
}

export function AppShell({ children, userName }: { children: React.ReactNode; userName?: string }) {
  const pathname = usePathname();
  const { t, lang, setLang } = useLang();
  const moreRef = useRef<HTMLDialogElement>(null);
  const other = lang === "en" ? "हिंदी" : "English";
  const swap = () => setLang(lang === "en" ? "hi" : "en");

  return (
    <div className="mx-auto min-h-dvh max-w-[1440px]">
      <header className="flex items-center justify-between gap-6 px-5 pt-3 md:px-10 lg:pt-5">
        <Link href="/app" className="inline-flex min-h-11 items-center" aria-label="Backtrack home">
          <Wordmark />
        </Link>
        <nav aria-label={t("Main", "मुख्य")} className="mr-auto hidden items-center gap-1 lg:flex">
          {TOP.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`inline-flex min-h-11 items-center px-3.5 font-semibold ${active ? "slip -rotate-1" : "underline-offset-4 hover:underline"}`}>
                {t(item.en, item.hi)}
              </Link>
            );
          })}
        </nav>
        <nav aria-label={t("More", "और")} className="hidden items-center gap-1 text-[.95rem] text-muted lg:flex">
          {REST.map((item) => {
            const active = isActive(pathname, item);
            return (
              <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`inline-flex min-h-11 items-center px-3 font-semibold ${active ? "slip rotate-1" : "underline-offset-4 hover:underline"}`}>
                {t(item.en, item.hi)}
              </Link>
            );
          })}
          <button className="min-h-11 px-3 font-semibold underline-offset-4 hover:underline" onClick={swap} aria-label={t("Switch to Hindi", "अंग्रेज़ी में बदलें")}>{other}</button>
          {userName && <span className="max-w-[12ch] truncate px-3">{userName}</span>}
        </nav>
        <button className="-mr-2 grid size-11 place-items-center lg:hidden" aria-label={t("More", "और")} onClick={() => moreRef.current?.showModal()}>
          <Menu size={24} aria-hidden />
        </button>
      </header>

      <main id="main" className="min-w-0 pb-28 lg:pb-10">
        {children}
      </main>

      {/* On a phone the four everyday pages sit on a strip of paper within thumb's reach. */}
      <nav aria-label={t("Main", "मुख्य")} className="card fixed inset-x-3 bottom-3 z-30 flex justify-around p-1.5 lg:hidden">
        {DOCK.map((item) => {
          const active = isActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex min-h-13 flex-1 flex-col items-center justify-center gap-0.5 rounded text-xs font-bold ${active ? "bg-tape text-ink" : "text-ink-2"}`}>
              <Icon size={19} aria-hidden />
              {t(item.en, item.hi)}
            </Link>
          );
        })}
      </nav>

      <dialog ref={moreRef} className="sheet" aria-label={t("More", "और")}>
        <div className="p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-xl font-extrabold">{t("Go to", "यहां जाएं")}</h2>
            <button className="grid size-11 place-items-center rounded hover:bg-paper-2" onClick={() => moreRef.current?.close()} aria-label={t("Close", "बंद करें")}>
              <X size={20} aria-hidden />
            </button>
          </div>
          <div className="grid divide-y divide-line">
            {NAV.map((item) => {
              const Icon = item.icon;
              return (
                <Link key={item.href} href={item.href} onClick={() => moreRef.current?.close()} className="flex min-h-12 items-center gap-3 font-semibold hover:bg-paper-2">
                  <Icon size={19} aria-hidden /> {t(item.en, item.hi)}
                </Link>
              );
            })}
            <button className="flex min-h-12 items-center gap-3 text-left font-semibold hover:bg-paper-2" onClick={swap}>
              <span aria-hidden className="w-[19px] text-center">अ</span> {lang === "en" ? "हिंदी में देखें" : "View in English"}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 px-5 pb-7 pt-9 md:px-10 lg:pt-12">
      <div className="max-w-2xl">
        <h1 className="text-[clamp(2.25rem,4.4vw,3.75rem)] font-extrabold tracking-[-0.04em]">{title}</h1>
        {sub && <p className="mt-3 max-w-[56ch] text-lg text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
