import { format } from "date-fns";
import { postDay } from "@/lib/post-day";
import { cn } from "@/lib/cn";

interface PostMetaProps {
  date: string;
  /** When it was last revised, if it has been. */
  updated?: string;
  dateFormat?: string;
  readingTimeMinutes?: number;
  /** Unpublished: only `next dev` renders these, so say so loudly. */
  draft?: boolean;
  className?: string;
}

export function PostMeta({
  date,
  updated,
  dateFormat = "MMM d, yyyy",
  readingTimeMinutes,
  draft = false,
  className,
}: PostMetaProps) {
  return (
    <div
      className={cn(
        "inst flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground",
        className,
      )}
    >
      {draft && <span className="shrink-0 border border-pink px-1.5 text-pink">draft</span>}
      <span className="shrink-0">
        Published <time dateTime={date}>{format(postDay(date), dateFormat)}</time>
      </span>
      {updated && (
        <span className="shrink-0 before:mr-3 before:text-border-hover before:content-['/']">
          Updated <time dateTime={updated}>{format(postDay(updated), dateFormat)}</time>
        </span>
      )}
      {readingTimeMinutes !== undefined && (
        <span className="shrink-0 before:mr-3 before:text-border-hover before:content-['/']">
          {readingTimeMinutes} min read
        </span>
      )}
    </div>
  );
}
