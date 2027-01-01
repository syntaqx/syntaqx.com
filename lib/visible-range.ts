/**
 * The rows [start, end) a virtual list draws: the ones in view, plus a few
 * either side. Clamped, because a rubber-band bounce reports a scrollTop
 * above the top or past the end.
 */
export function visibleRange(
  scrollTop: number,
  { rowHeight, height, count, overscan }: VirtualList,
): { start: number; end: number } {
  const maxTop = Math.max(0, count * rowHeight - height);
  const top = Math.min(maxTop, Math.max(0, scrollTop));
  return {
    start: Math.max(0, Math.floor(top / rowHeight) - overscan),
    end: Math.min(count, Math.ceil((top + height) / rowHeight) + overscan),
  };
}

export interface VirtualList {
  rowHeight: number;
  /** The scroller's height, in the same pixels as rowHeight. */
  height: number;
  count: number;
  overscan: number;
}
