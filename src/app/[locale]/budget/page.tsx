import type {Metadata} from "next";
import {setRequestLocale} from "next-intl/server";
import type {AppLocale} from "@/i18n/routing";
import {localizedMetadata} from "@/lib/seo";
import {catalogEntries} from "@/lib/catalog/page-data";
import {practicalModels} from "@/data/practical-models";
import {eligibleTemplate} from "@/lib/practical/configurator";
import {ProcurementPlanner} from "@/components/procurement-planner";
import {LocalProjects} from "@/components/local-projects";
import {LocalDataTools} from "@/components/local-data-tools";
import {OfflineLibrary} from "@/components/offline-library";
import {TemplateConfigurator} from "@/components/practical/template-configurator";
import {BudgetBuilder, type UpgradeHint} from "@/components/budget-builder";
import {upgradeEdges, upgradeChain} from "@/data/upgrades";
import {catalogEntry} from "@/lib/catalog/entries";
import {taxonomyLabel, budgetClassValues} from "@/lib/catalog/taxonomy";

export async function generateMetadata({params}: {params: Promise<{locale: AppLocale}>}): Promise<Metadata> {
  const {locale} = await params;
  return localizedMetadata({
    locale,
    titleSr: "Budžetska skloništa",
    titleEn: "Budget shelter builds",
    descriptionSr: "Skloništa za mačke i pse prema iznosu koji imate, sa vašim cenama materijala, troškom po skloništu i po životinji i putanjom nadogradnje.",
    descriptionEn: "Cat and dog shelters for the amount you have, using your own material prices, with cost per shelter and per animal and an upgrade path.",
    srPath: "/sr/budzet",
    enPath: "/en/budget"
  });
}

export default async function BudgetPage({params}: {params: Promise<{locale: AppLocale}>}) {
  const {locale: routeLocale} = await params;
  const locale: AppLocale = routeLocale === "en" ? "en" : "sr";
  setRequestLocale(locale);
  const isSr = locale === "sr";
  const entries = catalogEntries();
  const upgrades: Record<string, UpgradeHint> = {};
  for (const edge of upgradeEdges) {
    if (upgrades[edge.from]) continue;
    const target = edge.to ? catalogEntry(edge.to) : null;
    upgrades[edge.from] = {from: edge.from, to: edge.to, nameSr: target?.nameSr ?? edge.addsSr, nameEn: target?.nameEn ?? edge.addsEn, stages: upgradeChain(edge.from).slice(1)};
  }

  return (
    <section className="page-hero">
      <div className="shell">
        <span className="kicker">{isSr ? "Budžet" : "Budget"}</span>
        <h1>{isSr ? "Imam određeni budžet" : "I have a set budget"}</h1>
        <p className="page-lead">
          {isSr
            ? "Izaberite iznos i unesite cene koje stvarno plaćate. Rezultat pokazuje šta staje u budžet, šta prelazi i gde nedostaju cene da bi se to znalo."
            : "Choose an amount and enter the prices you actually pay. The result shows what fits, what goes over and where prices are missing to know."}
        </p>
        <ol className="budget-scale" aria-label={isSr ? "Klase troška" : "Cost classes"}>
          {budgetClassValues.map((value) => <li key={value}>{taxonomyLabel("budgetClass", value, locale)}</li>)}
        </ol>
        <BudgetBuilder locale={locale} entries={entries} upgrades={upgrades} />
        <ProcurementPlanner locale={locale} entries={entries} />
        <LocalProjects locale={locale} entries={entries} />
        <TemplateConfigurator locale={locale} models={practicalModels.filter(eligibleTemplate)} />
        <OfflineLibrary locale={locale} entries={entries}/>
        <LocalDataTools locale={locale}/>
      </div>
    </section>
  );
}
