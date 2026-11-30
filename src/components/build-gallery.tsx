import type {AppLocale} from "@/i18n/routing";
import {Link} from "@/i18n/navigation";
import {verifiedBuildRecords} from "@/data/build-gallery";

export function BuildGallery({locale}: {locale: AppLocale}) {
  const sr = locale === "sr";
  return <section className="section-inline" id="build-gallery">
    <span className="kicker">{sr ? "Galerija zajednice" : "Community gallery"}</span>
    <h2>{sr ? "Realizovana skloništa i iskustva" : "Completed shelters and field experiences"}</h2>
    {verifiedBuildRecords.length === 0 ? <p>{sr ? "Još nema javno pregledanih realizacija Šapice planova. Ne prikazujemo izmišljene fotografije ili testove." : "No publicly reviewed Šapice builds yet. We do not display fabricated photos or tests."}</p> : <div className="guide-articles">{verifiedBuildRecords.map((record) => <article key={record.id} className="guide-article">
      <h3><Link href={{pathname: "/models/[slug]", params: {slug: record.modelSlug}}}>{record.modelSlug}</Link></h3>
      <p>{record.builtOn} · <code>{record.planFingerprint}</code></p>
      <p>{sr ? record.summarySr : record.summaryEn}</p>
      <a href={record.publicEvidenceUrl} target="_blank" rel="noreferrer">{sr ? "Javni dokaz" : "Public evidence"}</a>
    </article>)}</div>}
    <h3>{sr ? "Kako prijaviti realizaciju" : "How to submit a build"}</h3>
    <p>{sr ? "Izvezite JSON evidencije sa stranice tačnog modela. Po želji otvorite javni GitHub issue sa identitetom plana, datumom, zapažanjima i fotografijama za koje imate pravo objave. Uklonite lične podatke, metapodatke fotografija i tačnu lokaciju životinja. Objavljivanje nije automatsko: održavalac pregleda i odobrava zapis." : "Export the evidence JSON from the exact model page. Optionally open a public GitHub issue with plan identity, date, observations and photos you have permission to publish. Remove personal data, image metadata and exact animal locations. Publication is not automatic: a maintainer reviews and approves records."}</p>
    <p><a className="standalone-link" href="https://github.com/zoxknez/sapice/issues/new" target="_blank" rel="noreferrer">{sr ? "Otvori javnu prijavu na GitHub-u" : "Open a public GitHub submission"}</a></p>
    <h3>{sr ? "Spoljni primeri i inspiracija (nisu Šapice realizacije)" : "External examples and inspiration (not Šapice builds)"}</h3>
    <ul>
      <li><a href="https://www.alleycat.org/resources/feral-cat-shelter-options-gallery/" target="_blank" rel="noreferrer">Alley Cat Allies · Community Cat Shelter Options Gallery</a></li>
      <li><a href="https://alleycatadvocates.org/creating-winter-shelters/" target="_blank" rel="noreferrer">Alley Cat Advocates · Building Winter Shelters</a></li>
    </ul>
  </section>;
}
