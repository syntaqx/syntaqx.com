import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DocsHeader } from "@/components/docs-header";
import { bookParts } from "@/lib/books";
import { slugifyTag } from "@/lib/posts";

export interface DocsIndexEntry {
  href: string;
  title: string;
  description: string;
  /** The subheading it sits under, in a long section. */
  part?: string;
}

export interface DocsIndexCategory {
  name: string;
  /** The section folder (/docs/<section>/...), used as the anchor. */
  section: string;
  /** The sidebar band it sits in, headed once above its first category. */
  band?: string;
  docs: DocsIndexEntry[];
}

interface DocsIndexProps {
  /** Every doc, by section. */
  categories: DocsIndexCategory[];
  /** The intro paragraph under the title. */
  intro: ReactNode;
  eyebrow?: string;
  title?: string;
}

/**
 * /docs, in the same reading layout as the chapters: the sidebar comes from
 * the docs layout, and search is the site's Ctrl K.
 */
export function DocsIndex({
  categories,
  intro,
  eyebrow = "Docs",
  title = "Documentation",
}: DocsIndexProps) {
  // The first section is the featured "start here" strip; the rest are lists.
  const [featured, ...sections] = categories;

  return (
    <div>
      <DocsHeader eyebrow={eyebrow} title={title}>
        <div className="max-w-3xl text-muted-foreground">{intro}</div>
      </DocsHeader>

      <div className="space-y-16">
        {featured && <Featured category={featured} />}
        {sections.map((category, i) => {
          const Heading = category.band ? "h3" : "h2";
          const PartHeading = category.band ? "h4" : "h3";
          const newBand = category.band && category.band !== sections[i - 1]?.band;
          const bandId = slugifyTag(category.band ?? "");
          // Product's folder already anchors its first section, so the band goes without.
          const idTaken = sections.some((s) => s.section === bandId);
          return (
            <Fragment key={category.section}>
              {newBand && (
                <h2
                  id={idTaken ? undefined : bandId}
                  className="scroll-mt-24 text-2xl text-foreground"
                >
                  {category.band}
                </h2>
              )}
              <section id={category.section} className="scroll-mt-24">
                <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
                  <Heading className="eyebrow">{category.name}</Heading>
                  <span className="inst text-muted-foreground">{category.docs.length}</span>
                </div>
                {bookParts(category.docs).map(({ title, docs }) => (
                  <Fragment key={title}>
                    {title && (
                      <PartHeading className="mt-8 text-sm font-semibold text-foreground">
                        {title}
                      </PartHeading>
                    )}
                    <ul className="grid sm:grid-cols-2 sm:gap-x-10">
                      {docs.map((doc) => (
                        <DocRow key={doc.href} doc={doc} />
                      ))}
                    </ul>
                  </Fragment>
                ))}
              </section>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

function Featured({ category }: { category: DocsIndexCategory }) {
  return (
    <section id={category.section} aria-label={category.name} className="scroll-mt-24">
      <p className="eyebrow mb-4">{category.name}</p>
      <ul className="grid gap-3">
        {category.docs.map((doc) => (
          <li key={doc.href}>
            <Link
              href={doc.href}
              className="group flex items-center justify-between gap-6 border border-border bg-card p-5 transition-colors hover:border-primary/60"
            >
              <div>
                <h3 className="text-xl/tight  text-foreground transition-colors group-hover:text-primary">
                  {doc.title}
                </h3>
                <p className="mt-1.5 max-w-2xl text-sm/relaxed  text-muted-foreground">
                  {doc.description}
                </p>
              </div>
              <ArrowRight
                size={18}
                className="shrink-0 text-muted-foreground transition-all group-hover:translate-x-0.5 group-hover:text-primary"
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function DocRow({ doc }: { doc: DocsIndexEntry }) {
  return (
    <li className="border-b border-border">
      <Link href={doc.href} className="group block py-4">
        <span className="block text-lg/tight  text-foreground transition-colors group-hover:text-primary">
          {doc.title}
        </span>
        <span className="mt-1 line-clamp-2 block text-[0.8rem] leading-relaxed text-muted-foreground">
          {doc.description}
        </span>
      </Link>
    </li>
  );
}
