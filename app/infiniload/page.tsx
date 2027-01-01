import { Check, Heart } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ReferencesCard, ToolAside, ToolCard } from "@/components/tool-controls";
import { pageMetadata } from "@/lib/metadata";
import { Question } from "./question";
import { UuidList } from "./uuid-list";

// The Stack Overflow question on this page links here, so this URL stays put.
export const metadata = pageMetadata(
  "/infiniload",
  "infiniload: Every UUID in One Scrolling List",
  "Scroll through all 5.3 undecillion v4 UUIDs in your browser: a tribute to the virtual list demo I had at this address in 2013.",
);

export default function InfiniloadPage() {
  return (
    <div>
      <PageHeader label="from the archive" title="infiniload">
        <p className="wrap-anywhere">
          In 2013 I tried to render a list of a bajillion things, got stuck, and linked my demo on
          Stack Overflow. Then the demo disappeared and the link didn&apos;t. So here it is again,
          with an actual bajillion: all 5,316,911,983,139,663,491,615,228,241,121,378,304 version 4
          UUIDs.
        </p>
      </PageHeader>

      <Question />

      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="min-w-0 flex-1">
          <UuidList />
        </div>

        <ToolAside>
          <ToolCard icon={<Check />} title="My answer, 13 years late">
            <ul className="flex list-disc flex-col gap-3 pl-4">
              <li>
                Let the browser scroll. Use a real <code>overflow: auto</code> box with a list
                inside it as tall as every row, and only swap which rows exist.
              </li>
              <li>
                Browsers cap an element&apos;s height. Past that, scroll a long stretch of the list
                and re-center it when scrolling stops. This one is 200,000 rows.
              </li>
              <li>
                Render a few extra rows above and below. Scrolling can get ahead of your script, and
                those rows cover the gap.
              </li>
              <li>
                Skip <code>-webkit-overflow-scrolling: touch</code>. iPhones and iPads haven&apos;t
                needed it since iOS 13.
              </li>
            </ul>
            <p>
              Nothing is loaded or stored. Each row number is shuffled into its UUID on the spot,
              and the shuffle runs backwards to find a UUID&apos;s row.{" "}
              <a
                href="https://github.com/syntaqx/syntaqx.com/blob/main/app/infiniload/uuid-list.tsx"
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                Read the code
              </a>
              .
            </p>
          </ToolCard>

          <ToolCard icon={<Heart />} title="A tribute">
            <p>
              I was working on this problem early in my career, and that work has been lost. This
              page is my tribute to it.
            </p>
            <p>
              The UUIDs come from{" "}
              <a
                href="https://everyuuid.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                everyuuid.com
              </a>
              , a more modern take on the same problem by nolen (eieio), who also wrote up{" "}
              <a
                href="https://eieio.games/blog/writing-down-every-uuid/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                how it works
              </a>
              . The code here is my own.
            </p>
          </ToolCard>

          <ReferencesCard
            links={[
              {
                href: "https://webkit.org/blog/9674/new-webkit-features-in-safari-13/",
                label: "WebKit - Accelerated scrolling in iOS 13",
              },
              { href: "/tools/uuid", label: "UUID / ULID Generator" },
            ]}
          />
        </ToolAside>
      </div>
    </div>
  );
}
