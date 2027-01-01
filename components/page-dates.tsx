import { format } from "date-fns";

const day = (date: string) => format(new Date(date), "MMM d, yyyy");

/** When a page was first published and, if that was a later day, last updated. */
export function PageDates({ published, modified }: { published?: string; modified?: string }) {
  const updated = modified && (!published || day(modified) !== day(published));
  return (
    <>
      {published && (
        <span>
          Published <time dateTime={published}>{day(published)}</time>
        </span>
      )}
      {updated && (
        <span>
          Updated <time dateTime={modified}>{day(modified)}</time>
        </span>
      )}
    </>
  );
}
