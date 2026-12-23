"use client";

import { postAI, type AIPhase } from "@/lib/ai/progress";
import { AIWait } from "@/components/ui/AIWait";

import { SaveNotice, useSave } from "./SaveNotice";
import { useRef, useState } from "react";
import { Camera, ImageUp, RotateCcw } from "lucide-react";
import { imageProblem, prepareImage } from "@/lib/image";
import { nextStepAfter } from "@/lib/flow";
import { recordOutcome } from "@/app/app/map/[id]/learn-actions";
import { NextStepBar } from "./NextStepBar";
import type { XrayOut } from "@/lib/ai/schemas";

type MapOption = { id: string; label: string };
type Result = XrayOut & { nodeName: string | null };

export function XRay({ maps, defaultMapId }: { maps: MapOption[]; defaultMapId: string | null }) {
  const { save, retry } = useSave();
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const [mapId, setMapId] = useState(defaultMapId ?? maps[0]?.id ?? "");
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<AIPhase>();
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  async function run(file: File) {
    setError(null);
    setResult(null);
    const problem = imageProblem(file);
    if (problem) return setError(problem);
    setProgress(undefined);
    setBusy(true);
    try {
      const image = await prepareImage(file);
      setPreview(`data:${image.mediaType};base64,${image.base64}`);
      const res = await postAI("/api/ai/xray", { mapId: mapId || null, image }, setProgress);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Couldn't read that photo.");
      setResult(body);
      if (mapId && body.nodeId && body.brokenLine >= 0)
        save(() => recordOutcome({ mapId, nodeId: body.nodeId, misconceptions: [{ tag: body.misconceptionTag, text: body.misconception }], session: `X-ray found a mistake about ${body.nodeName}` }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that photo.");
    } finally {
      setBusy(false);
    }
  }

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (f) void run(f);
  };

  return (
    <div className="grid max-w-6xl gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1fr)]">
      <SaveNotice retry={retry} />
      <div>
        <div className="print-card mt-3 grid gap-5 p-6 sm:p-7">
          {maps.length > 0 ? (
            <label className="grid gap-1.5 font-semibold">
              Which subject is this?
              <select className="field font-normal" value={mapId} onChange={(e) => setMapId(e.target.value)}>
                {maps.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                <option value="">Not sure, or none of these</option>
              </select>
            </label>
          ) : (
            <p className="text-muted">Make a map from your notes first and X-ray can also tell you which topic the mistake is really about.</p>
          )}
          <div
            className="rounded border-2 border-dashed border-edge p-6"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void run(f); }}
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="Your working" className="mx-auto max-h-80" />
            ) : (
              <>
                <p className="font-display text-2xl font-extrabold leading-tight tracking-[-0.03em]">A photo of a question you got wrong</p>
                <p className="mt-2 text-muted">Get all your working in. Handwriting is fine.</p>
              </>
            )}
            <div className="mt-5 flex flex-wrap gap-2">
              <button className="btn btn-primary" onClick={() => camRef.current?.click()} disabled={busy}><Camera size={16} aria-hidden /> Take photo</button>
              <button className="btn btn-soft" onClick={() => fileRef.current?.click()} disabled={busy}><ImageUp size={16} aria-hidden /> Upload</button>
            </div>
            <input ref={camRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={pick} aria-label="Take a photo" />
            <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={pick} aria-label="Upload a photo" />
          </div>
          <p className="text-sm text-muted">Photos are sent to Google&apos;s free Gemini AI to be read and aren&apos;t stored by Backtrack. Don&apos;t include names or faces.</p>
        </div>
      </div>

      <div className="grid content-start gap-7" aria-live="polite">
        {busy && <AIWait phase={progress} label="Reading your working" />}
        {error && (
          <div role="alert" className="alert grid gap-3">
            <p>{error}</p>
            <button className="btn btn-soft btn-sm justify-self-start" onClick={() => fileRef.current?.click()}><RotateCcw size={16} aria-hidden /> Try another photo</button>
          </div>
        )}
        {result && !result.readable && <div className="card p-5"><p className="font-semibold">I couldn&apos;t read any working in that photo. Try a closer, brighter shot.</p></div>}
        {result && result.readable && (
          <>
            <section className="print-card ruled mt-3 pb-8 pr-5 pt-8" aria-labelledby="lines-h">
              <h2 id="lines-h" className="font-body text-base font-semibold leading-8 tracking-normal text-muted">Your working</h2>
              <ol className="font-hand text-[1.25rem] font-medium">
                {result.lines.map((l, i) => (
                  <li key={i} className={`px-2 [overflow-wrap:anywhere] ${i === result.brokenLine ? "bg-broken" : i > result.brokenLine && result.brokenLine >= 0 ? "text-muted" : ""}`}>
                    {l}
                    {i === result.brokenLine && <span className="block font-body text-base font-bold">This is where it goes wrong</span>}
                  </li>
                ))}
              </ol>
            </section>
            {result.brokenLine >= 0 ? (
              <section aria-labelledby="mis-h" className="text-lg">
                <h2 id="mis-h" className="text-[clamp(1.6rem,2.8vw,2.25rem)] font-extrabold">{result.misconception}</h2>
                <p className="mt-3">{result.explanation}</p>
                {result.correctedLine && <p className="mt-4"><span className="font-semibold">It should be</span> <span className="ml-1 inline-block rounded bg-lit px-3 py-1 font-hand text-xl font-semibold">{result.correctedLine}</span></p>}
                {result.nodeName && <p className="mt-4">So this one is really about <strong>{result.nodeName}</strong>.</p>}
              </section>
            ) : (
              <div className="card p-5"><p className="font-semibold">Every line checks out. If it was marked wrong, check the question asked for what you gave.</p></div>
            )}
            {mapId && result.nodeId && result.brokenLine >= 0 && result.nodeName && (
              <NextStepBar mapId={mapId} step={nextStepAfter({ kind: "xray", nodeId: result.nodeId })} nodeName={result.nodeName} note="Find out whether something underneath is missing." />
            )}
          </>
        )}
      </div>
    </div>
  );
}
