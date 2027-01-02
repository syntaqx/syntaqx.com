import { PageHeader } from "@/components/page-header";
import { pageMetadata } from "@/lib/metadata";
import { Answer } from "./answer";
import { Question } from "./question";
import { UuidList } from "./uuid-list";

// The Stack Overflow question linked to /infiniload until 2027; copies of it still do, so that redirects here (next.config.ts).
export const metadata = pageMetadata(
  "/projects/infiniload",
  "infiniload: Every UUID in One Scrolling List",
  "Scroll through all 5.3 undecillion v4 UUIDs in your browser: a tribute to a virtual list demo I lost after 2013.",
);

export default function InfiniloadPage() {
  return (
    <div>
      <PageHeader label="from the archive" title="infiniload">
        <p className="text-sm wrap-anywhere">
          An actual bajillion UUIDs: 5,316,911,983,139,663,491,615,228,241,121,378,304 of them.
        </p>
      </PageHeader>

      {/* The answer sits on the question's corner like a reply in a text thread. */}
      <div className="mb-8 lg:grid">
        <Question className="lg:col-start-1 lg:row-start-1 lg:mr-4 lg:mb-12" />
        <Answer className="relative -mt-4 ml-auto max-w-88 pl-4 sm:pl-0 lg:col-start-1 lg:row-start-1 lg:self-end" />
      </div>

      <UuidList />

      <footer className="mt-12 border-t border-border pt-6 text-sm/relaxed  text-muted-foreground">
        <p className="max-w-3xl">
          A tribute to a problem I was working on early in my career, and to the code for it, which
          has been lost. The UUIDs come from{" "}
          <a
            href="https://everyuuid.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            everyuuid.com
          </a>
          , a more modern take by nolen (eieio), who also wrote up{" "}
          <a
            href="https://eieio.games/blog/writing-down-every-uuid/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-link"
          >
            how it works
          </a>
          .
        </p>
      </footer>
    </div>
  );
}
