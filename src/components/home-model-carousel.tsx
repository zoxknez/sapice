"use client";

import {useEffect, useMemo, useRef, useState, useSyncExternalStore, type FocusEvent} from "react";
import {Link} from "@/i18n/navigation";
import type {AppLocale} from "@/i18n/routing";
import type {CatalogEntry} from "@/lib/catalog/entries";
import {taxonomyLabel} from "@/lib/catalog/taxonomy-core";
import {PracticalThumbnail} from "@/components/catalog/practical-thumbnail";

type CarouselModel = Pick<CatalogEntry, "id" | "slug" | "nameSr" | "nameEn" | "designClass" | "budgetClass" | "footprint" | "sketch">;

const MODELS_PER_PAGE = 3;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function subscribeReducedMotion(onChange: () => void) {
  const preference = window.matchMedia(REDUCED_MOTION_QUERY);
  preference.addEventListener("change", onChange);
  return () => preference.removeEventListener("change", onChange);
}
const readReducedMotion = () => window.matchMedia(REDUCED_MOTION_QUERY).matches;
// Unknown on the server: rotation stays off until the client has read the preference.
const readReducedMotionOnServer = () => null;
const ROTATION_INTERVAL_MS = 6500;

export function HomeModelCarousel({models, locale}: {
  models: CarouselModel[];
  locale: AppLocale;
}) {
  const pageCount = Math.max(1, Math.ceil(models.length / MODELS_PER_PAGE));
  const [currentPage, setCurrentPage] = useState(0);
  const [rotationEnabled, setRotationEnabled] = useState(true);
  const [manualMotionOverride, setManualMotionOverride] = useState(false);
  const reducedMotionPreference = useSyncExternalStore<boolean | null>(subscribeReducedMotion, readReducedMotion, readReducedMotionOnServer);
  const motionPreferenceReady = reducedMotionPreference !== null;
  const prefersReducedMotion = reducedMotionPreference === true;
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const showcase=useRef<HTMLElement>(null);
  const [inViewport,setInViewport]=useState(false);
  const [documentVisible,setDocumentVisible]=useState(false);
  useEffect(()=>{
    const sync=()=>setDocumentVisible(document.visibilityState==="visible");
    sync();document.addEventListener("visibilitychange",sync);
    const target=showcase.current;
    let observer:IntersectionObserver|undefined;
    if(target&&typeof IntersectionObserver!=="undefined"){
      observer=new IntersectionObserver(entries=>setInViewport(entries.some(entry=>entry.isIntersecting)),{threshold:0});
      observer.observe(target);
    }else setInViewport(true);
    return()=>{observer?.disconnect();document.removeEventListener("visibilitychange",sync);};
  },[]);

  const visibleModels = useMemo(() => {
    if (models.length === 0) return [];
    return Array.from({length: Math.min(MODELS_PER_PAGE, models.length)}, (_, offset) =>
      models[(currentPage * MODELS_PER_PAGE + offset) % models.length]
    );
  }, [currentPage, models]);

  const rotationRequested = rotationEnabled && (!prefersReducedMotion || manualMotionOverride);
  const shouldRotate = motionPreferenceReady && documentVisible && inViewport && rotationRequested && !isHovered && !hasFocus && pageCount > 1;

  useEffect(() => {
    if (!shouldRotate) return;
    const timer = window.setInterval(() => {
      setCurrentPage((page) => (page + 1) % pageCount);
    }, ROTATION_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [pageCount, shouldRotate]);

  function showPage(page: number) {
    const nextPage = (page + pageCount) % pageCount;
    setCurrentPage(nextPage);
    setAnnouncement(locale === "sr"
      ? `Prikazana grupa ${nextPage + 1} od ${pageCount}.`
      : `Showing group ${nextPage + 1} of ${pageCount}.`);
  }

  function handleFocus(event: FocusEvent<HTMLElement>, focused: boolean) {
    const relatedTarget = event.relatedTarget as Node | null;
    if (!event.currentTarget.contains(relatedTarget)) setHasFocus(focused);
  }

  function toggleRotation() {
    const nextEnabled = !rotationRequested;
    setRotationEnabled(nextEnabled);
    setManualMotionOverride(nextEnabled);
  }

  return (
    <section
      className="hero-showcase"
      ref={showcase}
      aria-label={locale === "sr" ? "Izbor modela" : "Model selection"}
      aria-roledescription={locale === "sr" ? "karusel" : "carousel"}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={(event) => handleFocus(event, true)}
      onBlur={(event) => handleFocus(event, false)}
    >
      <div className="hero-showcase-top">
        <span>{locale === "sr" ? "Praktični modeli za manji budžet" : "Practical, budget-friendly models"}</span>
        <span>{String(currentPage + 1).padStart(2, "0")} / {String(pageCount).padStart(2, "0")}</span>
      </div>

      <div className="hero-model-grid" id="home-model-carousel-items" aria-live="off">
        {visibleModels.map((model, index) => {
          const name = locale === "sr" ? model.nameSr : model.nameEn;
          const dimensions = `${model.footprint.widthMm} × ${model.footprint.depthMm} × ${model.footprint.heightMm} mm`;
          return (
            <Link
              key={model.id}
              href={{pathname: "/models/[slug]", params: {slug: model.slug}}}
              locale={locale}
              className="hero-model-card"
              prefetch={false}
              aria-label={`${name}, ${dimensions}`}
              style={{animationDelay: `${index * 55}ms`}}
            >
              <span className="hero-model-visual">
                <PracticalThumbnail sketch={model.sketch} name={name} locale={locale} />
              </span>
              <span className="hero-model-tags">
                <span className="hero-model-tag">{taxonomyLabel("designClass", model.designClass, locale)}</span>
                <span className="hero-model-tag hero-model-budget">{taxonomyLabel("budgetClass", model.budgetClass, locale)}</span>
              </span>
              <strong>{name}</strong>
              <span className="hero-model-dimensions">{dimensions}</span>
            </Link>
          );
        })}
      </div>

      <div className="hero-carousel-controls">
        <button
          type="button"
          className="hero-carousel-control"
          onClick={() => showPage(currentPage - 1)}
          aria-label={locale === "sr" ? "Prethodna tri modela" : "Previous three models"}
          aria-controls="home-model-carousel-items"
          disabled={pageCount <= 1}
        >
          {locale === "sr" ? "Prethodni" : "Previous"}
        </button>
        <div className="hero-carousel-pages" role="group" aria-label={locale === "sr" ? "Stranice modela" : "Model groups"}>
          {Array.from({length: pageCount}, (_, index) => (
            <button
              key={index}
              type="button"
              className="hero-carousel-page"
              aria-label={locale === "sr" ? `Prikaži grupu ${index + 1}` : `Show group ${index + 1}`}
              aria-current={index === currentPage ? "true" : undefined}
              aria-controls="home-model-carousel-items"
              onClick={() => showPage(index)}
            />
          ))}
        </div>
        <button
          type="button"
          className="hero-carousel-control"
          onClick={() => showPage(currentPage + 1)}
          aria-label={locale === "sr" ? "Sledeća tri modela" : "Next three models"}
          aria-controls="home-model-carousel-items"
          disabled={pageCount <= 1}
        >
          {locale === "sr" ? "Sledeći" : "Next"}
        </button>
        <button
          type="button"
          className="hero-carousel-control hero-carousel-rotation"
          onClick={toggleRotation}
          aria-label={locale === "sr" ? "Automatska smena modela" : "Automatic model rotation"}
          aria-pressed={rotationRequested}
          disabled={pageCount <= 1}
        >
          {rotationRequested
            ? (locale === "sr" ? "Pauza" : "Pause")
            : (locale === "sr" ? "Pokreni" : "Play")}
        </button>
      </div>
      <span className="sr-only" aria-live="polite">{announcement}</span>

      <div className="hero-showcase-bottom">
        <div>
          <small>{locale === "sr" ? "PRISTUPAČNE OPCIJE" : "AFFORDABLE OPTIONS"}</small>
          <span>{models.length} {locale === "sr" ? "pristupačnih modela" : "affordable models"}</span>
        </div>
        <Link href="/models" locale={locale} className="hero-showcase-all">
          {locale === "sr" ? "Svi modeli" : "All models"}
        </Link>
      </div>
    </section>
  );
}
