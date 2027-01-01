/**
 * schema.org builders shared by every page that emits JSON-LD (rendered via
 * components/json-ld.tsx). Nodes reference each other by `@id`; references
 * also carry a name so they still read correctly on their own page.
 */
import { CONTACT_EMAIL, SITE_URL, socials } from "@/lib/constants";

const CONTEXT = "https://schema.org";

export const PERSON_ID = `${SITE_URL}/#person`;
// TechArticle is also typed Article: some crawlers (Ahrefs) only recognize
// the parent type.
const ARTICLE_TYPES = ["TechArticle", "Article"];
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

const abs = (path: string) =>
  path.startsWith("http") ? path : `${SITE_URL}${path === "/" ? "" : path}`;

export const personRef = {
  "@type": "Person",
  "@id": PERSON_ID,
  name: "Chase Pierce",
  url: SITE_URL,
};

export const orgRef = {
  "@type": "Organization",
  "@id": ORG_ID,
  name: "syntaqx",
  url: SITE_URL,
  logo: `${SITE_URL}/brand.svg`,
};

/** Homepage graph: the site, the person behind it, and the syntaqx brand. */
export function siteGraph({
  description,
  personDescription,
}: {
  description: string;
  personDescription: string;
}) {
  const sameAs = socials.map((s) => s.href);
  const contactPoint = {
    "@type": "ContactPoint",
    contactType: "professional inquiries",
    email: CONTACT_EMAIL,
    url: `${SITE_URL}/contact`,
  };
  return {
    "@context": CONTEXT,
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: "syntaqx",
        url: SITE_URL,
        description,
        inLanguage: "en",
        author: { "@id": PERSON_ID },
        publisher: { "@id": ORG_ID },
      },
      {
        ...orgRef,
        description,
        sameAs,
        founder: { "@id": PERSON_ID },
        contactPoint,
        address: {
          "@type": "PostalAddress",
          addressLocality: "South Jordan",
          addressRegion: "UT",
          addressCountry: "US",
        },
      },
      { ...personNode(personDescription), contactPoint },
    ],
  };
}

/** The person in full, for the pages about them. */
function personNode(description: string) {
  return {
    ...personRef,
    alternateName: "syntaqx",
    jobTitle: "Software Engineering Leader",
    description,
    sameAs: socials.map((s) => s.href),
  };
}

/**
 * /resume: a page about the person, whose text is also an Article about them
 * (crawlers that type the page as an article look for one).
 */
export function profilePage({
  path,
  headline,
  description,
  crumbs,
  datePublished,
  dateModified,
}: {
  path: string;
  headline: string;
  description: string;
  crumbs: Crumb[];
  datePublished?: string;
  dateModified?: string;
}) {
  const url = abs(path);
  return {
    "@context": CONTEXT,
    "@graph": [
      {
        "@type": "ProfilePage",
        "@id": url,
        url,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        mainEntity: personNode(description),
      },
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline,
        url,
        mainEntityOfPage: url,
        inLanguage: "en",
        author: { "@id": PERSON_ID },
        about: { "@id": PERSON_ID },
        publisher: orgRef,
        ...(datePublished && { datePublished }),
        ...(dateModified && { dateModified }),
      },
      breadcrumbList(crumbs),
    ],
  };
}

/**
 * A page that lists other pages: /docs, /ui, or a book's cover. Its intro is
 * an Article (crawlers that type the page as one look for it), and its list
 * is the page's main entity. A book's cover is also the Book its chapters are
 * part of (see `bookRef`), whose parts are the chapters' articles.
 */
export function collectionPage({
  name,
  description,
  path,
  crumbs,
  items,
  book = false,
  datePublished,
  dateModified,
}: {
  name: string;
  description: string;
  path: string;
  crumbs: Crumb[];
  items: { name: string; path: string }[];
  book?: boolean;
  datePublished?: string;
  dateModified?: string;
}) {
  const url = abs(path);
  const list = { ...itemListNode(name, path, items), "@id": `${url}#items` };
  const bookId = `${url}#book`;
  return {
    "@context": CONTEXT,
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": url,
        name,
        description,
        url,
        inLanguage: "en",
        isPartOf: { "@id": WEBSITE_ID },
        author: personRef,
        publisher: orgRef,
        mainEntity: { "@id": list["@id"] },
        ...(book && { about: { "@id": bookId } }),
      },
      {
        "@type": ARTICLE_TYPES,
        "@id": `${url}#article`,
        headline: name,
        description,
        url,
        mainEntityOfPage: url,
        inLanguage: "en",
        author: personRef,
        publisher: orgRef,
        isPartOf: { "@id": book ? bookId : WEBSITE_ID },
        ...(datePublished && { datePublished }),
        ...(dateModified && { dateModified }),
      },
      ...(book
        ? [
            {
              ...bookRef(name, path),
              description,
              url,
              inLanguage: "en",
              author: personRef,
              publisher: orgRef,
              hasPart: items.map((item) => ({
                "@type": ARTICLE_TYPES,
                "@id": `${abs(item.path)}#article`,
                name: item.name,
                url: abs(item.path),
              })),
            },
          ]
        : []),
      list,
      breadcrumbList(crumbs),
    ],
  };
}

/** A book, by the `@id` its cover gives it. */
export function bookRef(name: string, path: string) {
  return { "@type": "Book", "@id": `${abs(path)}#book`, name };
}

/** A collection page, by the `@id` it gives itself. */
export function pageRef(name: string, path: string) {
  return { "@type": "CollectionPage", "@id": abs(path), name };
}

export interface Crumb {
  name: string;
  path: string;
}

export function breadcrumbList(crumbs: Crumb[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: [{ name: "Home", path: "/" }, ...crumbs].map((c, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: c.name,
      item: abs(c.path),
    })),
  };
}

export function itemList(name: string, path: string, items: { name: string; path: string }[]) {
  return { "@context": CONTEXT, ...itemListNode(name, path, items) };
}

function itemListNode(name: string, path: string, items: { name: string; path: string }[]) {
  return {
    "@type": "ItemList",
    name,
    url: abs(path),
    numberOfItems: items.length,
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      url: abs(item.path),
    })),
  };
}

/** Docs pages and long-form explainers. Dates only when they really exist. */
export function article({
  type = "TechArticle",
  headline,
  description,
  path,
  crumbs,
  datePublished,
  dateModified,
  isPartOf,
}: {
  type?: "TechArticle" | "Article";
  headline: string;
  description: string;
  path: string;
  crumbs: Crumb[];
  datePublished?: string;
  dateModified?: string;
  /** The book or collection it belongs to (`bookRef`, `pageRef`). */
  isPartOf?: object;
}) {
  const url = abs(path);
  return {
    "@context": CONTEXT,
    "@graph": [
      {
        "@type": type === "TechArticle" ? ARTICLE_TYPES : type,
        // The id a book's `hasPart` points at.
        "@id": `${url}#article`,
        headline,
        description,
        url,
        mainEntityOfPage: url,
        inLanguage: "en",
        author: personRef,
        publisher: orgRef,
        ...(datePublished && { datePublished }),
        ...(dateModified && { dateModified }),
        ...(isPartOf && { isPartOf }),
      },
      breadcrumbList(crumbs),
    ],
  };
}

/** Free, in-browser developer tools. `related` lists the sibling tools the
 * page links to, emitted as an ItemList. */
export function webApplication({
  name,
  description,
  path,
  crumbs,
  related = [],
}: {
  name: string;
  description: string;
  path: string;
  crumbs: Crumb[];
  related?: { name: string; path: string }[];
}) {
  return {
    "@context": CONTEXT,
    "@graph": [
      {
        // Not also Product: Google reads Product + Offer as a merchant
        // listing and flags it for missing image, shipping and returns.
        "@type": "WebApplication",
        name,
        description,
        url: abs(path),
        applicationCategory: "DeveloperApplication",
        operatingSystem: "Any",
        browserRequirements: "Requires JavaScript",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
        author: personRef,
        publisher: orgRef,
      },
      breadcrumbList(crumbs),
      ...(related.length ? [itemListNode("More tools", path, related)] : []),
    ],
  };
}
