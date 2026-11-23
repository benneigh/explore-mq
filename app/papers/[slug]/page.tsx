// app/papers/[slug]/page.tsx
// One page per self-hosted paper, so Google Scholar indexes it from citation_* meta tags
// instead of guessing from the PDF. See PaperPage in data/papersData.ts.
import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LuArrowLeft, LuArrowRight, LuFileText } from "react-icons/lu";
import { pageMetadata, siteUrl } from "@/lib/seo";
import { Paper, PaperPage, papers, statusLabel } from "@/data/papersData";

interface PaperRouteProps {
  params: { slug: string };
}

type HostedPaper = Paper & { page: PaperPage };

const hostedPapers = papers.filter((p): p is HostedPaper => Boolean(p.page));
const findPaper = (slug: string) => hostedPapers.find((p) => p.page.slug === slug);

export const dynamicParams = false;

export function generateStaticParams() {
  return hostedPapers.map((p) => ({ slug: p.page.slug }));
}

export function generateMetadata({ params }: PaperRouteProps): Metadata {
  const paper = findPaper(params.slug);
  if (!paper) return {};
  const { page } = paper;
  const path = `/papers/${page.slug}`;
  return {
    ...pageMetadata(paper.title, page.abstract, path),
    title: { absolute: paper.title },
    keywords: page.keywords,
    // Highwire Press tags, the format Google Scholar's inclusion guidelines ask for.
    // One citation_author per author, in byline order; dates as YYYY/MM/DD.
    other: {
      citation_title: paper.title,
      citation_author: page.authors.map((a) => a.name),
      citation_publication_date: page.versionDate.split("-").join("/"),
      citation_pdf_url: `${siteUrl}${page.pdf}`,
      citation_abstract_html_url: `${siteUrl}${path}`,
      citation_language: "en",
      citation_keywords: page.keywords.join("; "),
    },
  };
}

const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00:00Z`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });

const PaperRoute = ({ params }: PaperRouteProps) => {
  const paper = findPaper(params.slug);
  if (!paper) notFound();
  const { page } = paper;

  const byAffiliation = page.authors.reduce<Record<string, string[]>>((acc, a) => {
    (acc[a.affiliation] = acc[a.affiliation] || []).push(a.name);
    return acc;
  }, {});
  const otherLinks = paper.links.filter(
    (l) => l.href !== page.pdf && l.href !== `/papers/${page.slug}`
  );

  return (
    <article>
      <section className="border-b border-ink/[0.07]">
        <div className="container-page pb-12 pt-10 sm:pt-14">
          <Link
            href="/papers"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-wine-800"
          >
            <LuArrowLeft aria-hidden="true" className="h-4 w-4" />
            All papers
          </Link>

          <p className="eyebrow mt-8">Preprint · {statusLabel[paper.status]}</p>
          <h1 className="mt-3 max-w-4xl text-balance font-serif text-3xl font-normal leading-tight sm:text-4xl lg:text-5xl">
            {paper.title}
          </h1>
          <p className="mt-6 max-w-4xl text-base leading-relaxed text-ink-soft">
            {page.authors.map((a) => a.name).join(", ")}
          </p>
          <p className="mt-2 text-sm text-ink-muted">
            <time dateTime={page.versionDate}>{formatDate(page.versionDate)}</time>
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <a href={page.pdf} target="_blank" rel="noopener noreferrer" className="btn-primary">
              <LuFileText aria-hidden="true" className="h-4 w-4" />
              Download PDF
            </a>
            {otherLinks.map((link) => (
              <Link key={link.label} href={link.href} className="btn-secondary">
                {link.label}
                <LuArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14 sm:py-16">
        <div className="container-page grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <h2 className="font-serif text-2xl font-normal">Abstract</h2>
            <p className="mt-4 text-pretty text-lg leading-relaxed text-ink">{page.abstract}</p>

            <h2 className="mt-10 font-serif text-xl font-normal">Keywords</h2>
            <ul className="mt-3 flex flex-wrap gap-2">
              {page.keywords.map((k) => (
                <li key={k} className="chip">
                  {k}
                </li>
              ))}
            </ul>
          </div>

          <aside className="lg:col-span-4">
            <h2 className="font-serif text-xl font-normal">Affiliations</h2>
            <dl className="mt-4 space-y-4 text-sm">
              {Object.entries(byAffiliation).map(([affiliation, names]) => (
                <div key={affiliation}>
                  <dt className="font-semibold text-ink">{affiliation}</dt>
                  <dd className="mt-0.5 leading-relaxed text-ink-soft">{names.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>
      </section>
    </article>
  );
};

export default PaperRoute;
