"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface VirtualListProps<T> {
  items: T[];
  itemHeight: number;
  overscan?: number;
  className?: string;
  renderItem: (item: T, index: number) => React.ReactNode;
  emptyFallback?: React.ReactNode;
}

/**
 * Windowed list renderer — avoids mounting thousands of DOM nodes.
 * Used on timeline and other large feeds.
 */
export function VirtualList<T>({
  items,
  itemHeight,
  overscan = 4,
  className,
  renderItem,
  emptyFallback,
}: VirtualListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState({ start: 0, end: 20 });

  const updateRange = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const height = el.clientHeight || 600;
    const scrollTop = el.scrollTop;
    const visible = Math.ceil(height / itemHeight) + overscan * 2;
    const start = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
    const end = Math.min(items.length, start + visible);
    setRange((prev) => (prev.start === start && prev.end === end ? prev : { start, end }));
  }, [itemHeight, items.length, overscan]);

  useEffect(() => {
    updateRange();
  }, [items.length, updateRange]);

  if (items.length === 0) {
    return <>{emptyFallback}</>;
  }

  const totalHeight = items.length * itemHeight;
  const offsetY = range.start * itemHeight;
  const visible = items.slice(range.start, range.end);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{ maxHeight: "70vh", overflow: "auto" }}
      onScroll={updateRange}
      role="list"
    >
      <div style={{ height: totalHeight, position: "relative" }}>
        <div style={{ transform: `translateY(${offsetY}px)` }}>
          {visible.map((item, i) => (
            <div key={range.start + i} style={{ minHeight: itemHeight }} role="listitem">
              {renderItem(item, range.start + i)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
