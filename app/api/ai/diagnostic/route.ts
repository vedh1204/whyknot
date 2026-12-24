import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { aiErrorResponse } from "@/lib/ai/client";
import { diagnosticFor } from "@/lib/ai/diagnostic";
import { aiResponse } from "@/lib/ai/once";

export const maxDuration = 300;
const Body = z.object({ mapId: z.uuid(), nodeId: z.string().max(60), round: z.number().int().min(0).max(20).default(0) });

/** Two diagnostic questions (main + follow-up) on one concept, plus this student's past misconceptions there. */
export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Bad request." }, { status: 400 });

  return aiResponse(req, user.id, parsed.data, async (report) => {
    try {
      const questions = await diagnosticFor({ ...parsed.data, userId: user.id, backup: req.headers.get("x-backtrack-backup") === "yes", signal: req.signal, report });
      return questions ? NextResponse.json(questions) : NextResponse.json({ error: "Concept not found." }, { status: 404 });
    } catch (e) {
      const { body, status } = aiErrorResponse(e);
      return NextResponse.json(body, { status });
    }
  });
}
