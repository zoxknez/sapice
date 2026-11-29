"use client";

import {useCallback, useEffect, useMemo, useRef, useState} from "react";
import type {BuildStep} from "@/lib/compiler";
import type {AppLocale} from "@/i18n/routing";
import {useLocalDraft} from "@/lib/use-local-draft";
import {modelBuildStepCopy} from "@/lib/model-presentation";

type BuildGuideProps={modelId:string;planFingerprint:string;steps:BuildStep[];locale:AppLocale};
export function BuildGuide(props:BuildGuideProps){return <BuildGuideBody key={props.modelId+":"+props.planFingerprint} {...props}/>;}
function BuildGuideBody({
  modelId,
  planFingerprint,
  steps,
  locale
}: {
  modelId: string;
  planFingerprint: string;
  steps: BuildStep[];
  locale: AppLocale;
}) {
  const isSr = locale === "sr";
  const storageKey = `sapice:build:${modelId}:${planFingerprint}`;
  const {value:completed,status,update:setCompleted}=useLocalDraft<string[]>(storageKey,()=>[],input=>Array.isArray(input)&&input.every(v=>typeof v==="string"&&steps.some(step=>step.id===v))?[...new Set(input as string[])]:null);
  const [focusIndex, setFocusIndex] = useState<number | null>(null);

  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  const closeFocusMode = useCallback(() => {
    setFocusIndex(null);
    window.requestAnimationFrame(() => triggerRef.current?.focus());
  }, []);

  const openFocusMode = (index: number) => {
    if (focusIndex === null) {
      triggerRef.current = document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    }
    setFocusIndex(index);
  };

  const focusModeOpen = focusIndex !== null;

  useEffect(() => {
    if (!focusModeOpen) return;
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    closeButtonRef.current?.focus();
    return()=>{document.body.style.overflow=previous;};
  }, [focusModeOpen]);

  useEffect(() => {
    if (focusIndex === null) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeFocusMode();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = dialog.querySelectorAll<HTMLElement>(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable.item(0);
      const last = focusable.item(focusable.length - 1);

      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
      } else if (!dialog.contains(document.activeElement)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeFocusMode, focusIndex]);

  const completeSet = useMemo(() => new Set(completed), [completed]);
  const doneCount = steps.filter((step) => completeSet.has(step.id)).length;
  const progress = steps.length === 0 ? 0 : Math.round((doneCount / steps.length) * 100);

  const toggle = (id: string) => {
    setCompleted((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    );
  };

  const focused = focusIndex === null ? null : steps[focusIndex];
  const focusedCopy = focused ? modelBuildStepCopy(focused, locale) : null;

  return (
    <>
      <div className="build-guide-head">
        <div>
          <strong>{doneCount} / {steps.length}</strong>
          <span>{isSr ? "koraka završeno" : "steps completed"}</span>
        </div>
        <div
          className="build-progress"
          role="progressbar"
          aria-label={isSr ? "Napredak izrade" : "Build progress"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progress}
        >
          <span style={{width: `${progress}%`}} />
        </div>
        <button type="button" onClick={() => openFocusMode(Math.max(0,steps.findIndex(step=>!completeSet.has(step.id))))} disabled={steps.length === 0||status==="LOADING"}>
          {isSr ? "Režim izrade" : "Build mode"}
        </button>
      </div>

      {status!=="READY"&&status!=="LOADING"&&<p role="status" className="warn-text">{isSr?"Napredak nije sačuvan lokalno. Prethodni zapis neće biti prepisan bez učitavanja sveže kopije.":"Progress is not saved locally. The previous record will not be overwritten without reloading a fresh copy."}</p>}
      <ol className="build-steps interactive">
        {steps.map((step, index) => {
          const done = completeSet.has(step.id);
          const copy = modelBuildStepCopy(step, locale);
          return (
            <li key={step.id} className={done ? "done" : ""}>
              <button
                type="button"
                className="step-check"
                aria-pressed={done}
                aria-label={
                  isSr
                    ? `${done ? "Označi kao nezavršeno" : "Označi kao završeno"}: ${copy.title}`
                    : `${done ? "Mark incomplete" : "Mark complete"}: ${copy.title}`
                }
                disabled={status==="LOADING"}
                onClick={() => toggle(step.id)}
              >
                {done ? "✓" : String(index + 1).padStart(2, "0")}
              </button>
              <div>
                <h3>{copy.title}</h3>
                <p>{copy.detail}</p>
                <button type="button" className="step-focus-link" disabled={status==="LOADING"} onClick={() => openFocusMode(index)}>
                  {isSr ? "Otvori korak" : "Open step"} →
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      {focused && focusedCopy && focusIndex !== null && (
        <div ref={dialogRef} className="build-focus" role="dialog" tabIndex={-1} aria-modal="true" aria-labelledby="build-focus-title">
          <div className="build-focus-card">
            <header>
              <div>
                <span className="kicker">
                  {isSr ? "Korak" : "Step"} {focusIndex + 1} / {steps.length}
                </span>
                <h2 id="build-focus-title">{focusedCopy.title}</h2>
              </div>
              <button
                type="button"
                className="focus-close"
                ref={closeButtonRef}
                aria-label={isSr ? "Zatvori režim izrade" : "Close build mode"}
                onClick={closeFocusMode}
              >
                ×
              </button>
            </header>

            <p>{focusedCopy.detail}</p>
            {status!=="READY"&&status!=="LOADING"&&<p role="status">{isSr?"Izmene nisu sačuvane lokalno.":"Changes are not saved locally."}</p>}

            <label className="focus-complete">
              <input
                type="checkbox"
                disabled={status==="LOADING"}
                checked={completeSet.has(focused.id)}
                onChange={() => toggle(focused.id)}
              />
              <span>{isSr ? "Ovaj korak je završen" : "This step is complete"}</span>
            </label>

            <footer>
              <button
                type="button"
                disabled={focusIndex === 0}
                onClick={() => setFocusIndex((value) => value === null ? 0 : Math.max(0, value - 1))}
              >
                ← {isSr ? "Prethodni" : "Previous"}
              </button>
              <button
                type="button"
                disabled={focusIndex === steps.length - 1}
                onClick={() => setFocusIndex((value) => value === null ? 0 : Math.min(steps.length - 1, value + 1))}
              >
                {isSr ? "Sledeći" : "Next"} →
              </button>
            </footer>
          </div>
        </div>
      )}
    </>
  );
}
