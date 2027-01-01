import { Heart, History, MousePointer2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { ReferencesCard, ToolAside, ToolCard } from "@/components/tool-controls";
import { pageMetadata } from "@/lib/metadata";
import { UuidList } from "./uuid-list";

// A Stack Overflow question of mine from 2013 links here, so this URL stays put.
const QUESTION =
  "https://stackoverflow.com/questions/15649995/how-to-get-mac-smooth-scrolling-to-work-on-an-element";

export const metadata = pageMetadata(
  "/infiniload",
  "infiniload: Every UUID in One Scrolling List",
  "Scroll through all 5.3 undecillion v4 UUIDs in your browser: an homage to everyuuid.com and to the virtual list demo I had at this address in 2013.",
);

export default function InfiniloadPage() {
  return (
    <div>
      <PageHeader label="since 2013" title="infiniload">
        <p className="wrap-anywhere">
          In 2013 this address had my attempt at rendering a list of a bajillion things and having
          the loading of it all make sense. That demo is long gone, so here&apos;s an homage to it
          with an actual bajillion: all 5,316,911,983,139,663,491,615,228,241,121,378,304 version 4
          UUIDs.
        </p>
      </PageHeader>

      <div className="flex flex-col gap-8 lg:flex-row">
        <div className="min-w-0 flex-1">
          <UuidList />
        </div>

        <ToolAside>
          <ToolCard icon={<Heart />} title="The idea isn't mine">
            <p>
              This is a remake of{" "}
              <a
                href="https://everyuuid.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-link"
              >
                everyuuid.com
              </a>{" "}
              by nolen (eieio), who got there first and wrote up{" "}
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

          <ToolCard icon={<History />} title="The 2013 version">
            <p>
              It only rendered the rows on screen, and it had one problem:{" "}
              <a href={QUESTION} target="_blank" rel="noopener noreferrer" className="text-link">
                I asked Stack Overflow
              </a>{" "}
              why the Mac&apos;s rubber-banding and fade-to-stop didn&apos;t work once the list had{" "}
              <code>overflow: auto</code>. The one answer suggested a JavaScript scrolling library.
            </p>
          </ToolCard>

          <ToolCard icon={<MousePointer2 />} title="What I'd answer now">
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
