import type {MetadataRoute} from "next";
import {siteUrl} from "@/lib/seo";
import {shelterModels} from "@/data/models";
import {practicalModels} from "@/data/practical-models";
import {landingTopics} from "@/data/landing-topics";
import {routing} from "@/i18n/routing";

/** Indexable static routes come from the routing table, so a new page cannot be forgotten here. */
const nonIndexable = new Set(["/offline"]);
const staticPairs: Array<[string, string]> = Object.entries(routing.pathnames)
  .filter(([route]) => !route.includes("[") && !nonIndexable.has(route))
  .map(([, localized]) => {
    const {sr, en} = typeof localized === "string" ? {sr: localized, en: localized} : localized;
    return [sr === "/" ? "" : sr, en === "/" ? "" : en];
  });

function alternates(sr: string, en: string) {
  return {languages: {"sr-Latn": sr, en, "x-default": sr}};
}

export default function sitemap(): MetadataRoute.Sitemap {
  const base = siteUrl;
  const pages: MetadataRoute.Sitemap = staticPairs.flatMap(([sr, en]) => [
    {url: `${base}/sr${sr}`, alternates: alternates(`${base}/sr${sr}`, `${base}/en${en}`)},
    {url: `${base}/en${en}`, alternates: alternates(`${base}/sr${sr}`, `${base}/en${en}`)}
  ]);

  for (const model of [...shelterModels, ...practicalModels]) {
    const sr = `${base}/sr/modeli/${model.slug}`;
    const en = `${base}/en/models/${model.slug}`;
    pages.push({url: sr, alternates: alternates(sr, en)}, {url: en, alternates: alternates(sr, en)});
  }

  for (const topic of landingTopics) {
    const sr = `${base}/sr/planovi/${topic.slugSr}`;
    const en = `${base}/en/plans/${topic.slugEn}`;
    pages.push({url: sr, alternates: alternates(sr, en)}, {url: en, alternates: alternates(sr, en)});
  }

  return pages;
}
