import type { Metadata } from "next";
import "@fontsource-variable/saira/wdth.css";
import { PowerScreen } from "@/components/power/PowerScreen";

export const metadata: Metadata = { title: "Find the break" };

export default function PowerPage() {
  return <PowerScreen />;
}
