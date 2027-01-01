import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import { markdownAlternates } from "@/lib/metadata";
import { getBookChapters } from "@/lib/docs";
import { Button } from "@/components/button";
import { DocsHeader } from "@/components/docs-header";
import { SceneArt } from "@/components/scene-art";
import { JsonLd } from "@/components/json-ld";
import { PageDates } from "@/components/page-dates";
import { collectionPage } from "@/lib/schema";
import { pageDates } from "@/lib/doc-dates";
import { BOOKS, bookParts, formatMinutes, getBook } from "@/lib/books";

interface Props {
  params: Promise<{ book: string }>;
}

export const dynamicParams = false;

export function generateStaticParams() {
  return BOOKS.map((b) => ({ book: b.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const book = getBook((await params).book);
  if (!book) return {};
  const title = book.type === "industry" ? `${book.name} Industry` : book.name;
  return {
    title,
    description: book.summary,
    alternates: markdownAlternates(`/books/${book.slug}`),
    openGraph: {
      title,
      description: book.summary,
      url: `/books/${book.slug}`,
      siteName: "syntaqx",
      type: "website",
    },
  };
}

/** A book's cover: what it covers, how it reads, every chapter. */
export default async function BookCover({ params }: Props) {
  const slug = (await params).book;
  const book = getBook(slug);
  const chapters = getBookChapters(slug);
  if (!book || chapters.length === 0) notFound();

  const minutes = chapters.reduce((sum, d) => sum + d.readingMinutes, 0);
  const cover = `/books/${book.slug}`;
  const dates = pageDates(chapters.map((c) => `content/books/${c.slug}.md`));

  return (
    <article>
      <JsonLd
        data={collectionPage({
          name: book.name,
          description: book.summary,
          path: cover,
          crumbs: [
            { name: "Books", path: "/books" },
            { name: book.name, path: cover },
          ],
          items: chapters.map((c) => ({ name: c.title, path: `/books/${c.slug}` })),
          book: true,
          ...dates,
        })}
      />
      <DocsHeader
        title={book.name}
        eyebrow={
          <>
            <Link href="/books" className="text-link">
              Books
            </Link>
            <span aria-hidden> · </span>
            {chapters.length} chapters
            <span aria-hidden> · </span>
            {formatMinutes(minutes)} read
          </>
        }
      >
        <div className="grid gap-x-10 lg:grid-cols-[minmax(0,1fr)_13rem]">
          <div>
            <div className="max-w-3xl space-y-3 text-subtle">
              {book.intro.map((p) => (
                <p key={p.slice(0, 32)}>{p}</p>
              ))}
            </div>
            <p
              data-pagefind-ignore
              className="inst mt-3 flex flex-wrap gap-x-5 gap-y-2 text-muted-foreground"
            >
              <PageDates published={dates.datePublished} modified={dates.dateModified} />
            </p>
            <div className="mt-5">
              <Button href={`/books/${chapters[0].slug}`}>
                Start reading
                <ArrowRight size={13} aria-hidden />
              </Button>
            </div>
          </div>
          <SceneArt
            scene={book.cover}
            label={`${book.name} cover art`}
            className="aspect-square self-start max-lg:hidden"
          />
        </div>
      </DocsHeader>

      {bookParts(chapters).map((part) => (
        <section key={part.title || "chapters"}>
          {part.title && (
            <h2 className="inst border-b border-border pt-8 pb-3 text-[0.6rem] text-muted-foreground">
              {part.title}
            </h2>
          )}
          <ol className="divide-y divide-border">
            {part.docs.map((doc) => {
              const i = chapters.indexOf(doc);
              return (
                <li key={doc.slug}>
                  <Link
                    href={`/books/${doc.slug}`}
                    className="group grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 py-5 sm:grid-cols-[3rem_minmax(0,1fr)_auto]"
                  >
                    <span className="inst pt-1 text-primary">{String(i + 1).padStart(2, "0")}</span>
                    <span>
                      <span className="block font-semibold text-foreground transition-colors group-hover:text-primary">
                        {doc.title}
                      </span>
                      <span className="mt-1 block text-sm/relaxed  text-muted-foreground">
                        {doc.description}
                      </span>
                    </span>
                    <span className="inst col-start-2 mt-2 text-muted-foreground sm:col-start-3 sm:mt-0 sm:pt-1">
                      {doc.readingMinutes} min
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </article>
  );
}
