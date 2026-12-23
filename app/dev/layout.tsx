import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell/AppShell";

/** Development-only previews with sample data, inside the same shell a signed-in student sees. */
export default function DevLayout({ children }: { children: React.ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return <AppShell userName="Guest">{children}</AppShell>;
}
