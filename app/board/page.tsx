import type { Metadata } from "next";
import "@fontsource-variable/shantell-sans";
import { BoardScreen } from "@/components/board/BoardScreen";
import { LOOKS, type LookName } from "@/components/board/looks";

export const metadata: Metadata = { title: "Find the tear" };

/** `?wall=yellow` or `?wall=pink` tries another colour scheme. */
export default async function BoardPage({ searchParams }: PageProps<"/board">) {
  const { wall } = await searchParams;
  const name = typeof wall === "string" && Object.hasOwn(LOOKS, wall) ? (wall as LookName) : "blue";
  return <BoardScreen wall={name} />;
}
