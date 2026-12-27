# ForgeHacks December 2026 entry

**Submit at:** https://forgehacks-december-2026.devpost.com
**Deadline:** Sun 27 Dec 2026, 10:30 PM IST (12:00 PM ET)
**Track:** AI + Education

## Project name

WhyKnot

## Elevator pitch (200 characters at most)

Stuck on slope? The real gap may be fractions. WhyKnot turns your notes into a map, finds the knot underneath and helps you fix it. Teachers see what the whole class is missing.

## Links

- https://whyknot-app.vercel.app
- https://whyknot-app.vercel.app/try?topic=slope
- https://github.com/vedh1204/whyknot

## Video

https://youtu.be/jodvUz_gTTY

## Built with

next.js, react, typescript, tailwindcss, three.js, supabase, postgresql, google-gemini, zod, pdf.js, vitest, vercel, claude-code

## Project story

<!-- story:start -->
## The problem

Two students are asked for the slope of the line through (1, 2) and (9, 8). The answer is 6/8 = 3/4.

- One writes **4/3**. They mixed up rise and run.
- The other writes **3/8**. They understood slope, then simplified 6/8 wrongly.

Both are told to revise slope. For the second student that won't help, because the knot is further down, in **fractions**.

It matters beyond one question. In large US and UK studies, primary-school knowledge of fractions and division predicted algebra and overall maths results 5 or 6 years later, even after accounting for general ability and family income ([Siegler et al., 2012](https://doi.org/10.1177/0956797612440101)).

AI tutors explain the topic you ask about. A stuck student often asks about the wrong one.

**Who it's for:** school and early university students in subjects that build on themselves, like maths and physics, and the teachers who can't trace every student's mistake by hand.

## What WhyKnot does

**WhyKnot finds the skill you're missing, not just the question you got wrong.**

1. **Map.** Upload your notes. AI turns them into a pinboard of topics, tied together by what each one needs first.
2. **Ask why.** Answer a few questions and say how sure you are. WhyKnot follows your mistakes down the string.
3. **Fix it.** Get a short lesson on the missing skill, with page references to your own notes.
4. **Prove it.** Answer new questions, explain the idea to an AI classmate, or spot a mistake planted in someone else's working.
5. **Keep it.** Quick checks come back after 1, 3, 7 and 14 days.

Got something wrong on paper? Take a photo, and **Mistake X-ray** looks for the first line that broke.

**For teachers:** share a six-character code. Students join without a name or email, and each finds their own gap. The teacher sees one map of the whole class and what to teach first. Results only appear once three students have finished, and one student's answers are never sent to the teacher's browser.

## Try it in two minutes

No account needed. Open the [slope demo](https://whyknot-app.vercel.app/try?topic=slope) and pretend to be the second student:

1. Choose **3/8**, then answer the next slope question correctly (−3).
2. For fractions, choose **3/8** and then **5/4**.
3. Answer the last two correctly: it increases by 8, and x = (y − 6)/3.

WhyKnot names **Fractions** as the gap. This demo's questions are written in advance, so it's instant. In the full app, AI writes them from your notes. There's also a [made-up sample class](https://whyknot-app.vercel.app/try/class).

## What I added during ForgeHacks

WhyKnot grew out of my earlier project, [Backtrack](https://github.com/VedhSontha/Backtrack), built 15 to 18 December. Backtrack already had the notes-to-map step, the diagnosis, the lessons, teach-back, spot the mistake, Mistake X-ray, the planner and the pilot mode.

**New between 23 and 26 December:**

- **Class view.** Join codes, anonymous totals, one shared class map, and database rules that stop anyone reading a single student's result.
- **Shared class questions.** A class uses one set of AI questions per topic instead of one set per student. That is what makes a full class possible on a free AI limit.
- **The pinboard.** A new 3D map made of paper cards, pins and string. Cards tear when there's a gap and heal when you fix it.
- **A new design for every screen,** with a new name and logo.
- **A new home,** with its own database and hosting, separate from Backtrack.

The commit history in the repo shows each step. There are now 409 automated tests, all passing.

## How it uses AI

A chatbot asked "why am I stuck?" can give a confident guess, and a different one tomorrow. So the work is split: **AI writes, code decides.**

| AI does | Ordinary code does |
|---|---|
| Finds the topics in your notes and what each one needs first | Removes loops and checks the map is usable |
| Writes questions where each wrong option matches a specific mix-up | Marks answers and picks the next question |
| Writes lessons and plays the classmate | Decides the result: a gap, a likely slip, not sure, or understood |
| Reads a photo of your working | Checks the format of every AI reply before you see it |

The same answers always give the same result, and marking them needs no AI call.

**Under the hood:** Next.js and React on Vercel, Three.js for the pinboard, and Supabase (Postgres) for accounts, files and row-level security. Google Gemini writes the content, and Zod checks its structure. If one Gemini model is busy or out of its free quota, the next one takes over.

## The hardest parts

**A class would drain the free AI limit in minutes.** Every student was getting their own generated questions. Now the first request writes a set for that topic and everyone after it shares it.

**Teachers need answers, students need privacy.** The class page only ever receives totals. The database refuses a direct request for one student's result, and a small class shows nothing until three people have finished.

**Being honest about uncertainty.** An early version of the diagnosis named a "root cause" when a student had answered everything correctly but called one answer a guess. I rewrote the rules, so a lucky guess doesn't count as understanding and one slip doesn't count as a gap.

## What I learned

The most useful thing AI does here isn't answering questions. It's writing *wrong answers that mean something*, so one tap shows how a student is thinking.

## What's next

I haven't measured whether WhyKnot improves results yet, so I'm not claiming it does. Ten students tried the earlier version, Backtrack, but not in a scored study. Next I want to run the built-in before-and-after quiz with a real class, compare the diagnoses with a teacher's, and let teachers correct a map. AI can also still make mistakes in the content it writes. WhyKnot now checks the plain-number sums in every "Spot the mistake" puzzle before showing it, and next I want to check algebra the same way.

## Tools and credits

- **AI in the app:** Google Gemini, with an optional OpenRouter backup
- **AI for building:** Claude Code wrote and tested much of the code under my direction
- **Video:** the app footage is real, with AI waiting times trimmed. The voiceover is AI-generated and the class shown is made up
- **Main libraries and services:** Next.js, React, TypeScript, Tailwind CSS, Three.js, Supabase, PDF.js, Zod, Vitest and Vercel. The full list is in `package.json`
- **Other hackathons:** the earlier project, Backtrack, was entered in Ryze Hacks 2026, ConstructEd 2026 and GenHacks
<!-- story:end -->
