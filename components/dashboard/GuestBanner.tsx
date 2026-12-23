import Link from "next/link";

export function GuestBanner() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 text-muted">
      <p>You&apos;re a guest. Add an email to keep your maps.</p>
      <Link href="/app/settings#account" className="inline-flex items-center min-h-11 font-semibold underline underline-offset-4">Save my work</Link>
    </div>
  );
}
