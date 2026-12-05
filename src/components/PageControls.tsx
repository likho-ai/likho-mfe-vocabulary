/** Search, filters and order above a vocabulary table, and the pager below it. */
import { Button } from '@likho-ai/ui';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { field } from '../lib/format';
import { PAGE_SIZES, SORTS, type PageAsk, type Sort } from '../lib/pages';

/** How long typing pauses before the search is asked for. */
export const SEARCH_PAUSE_MS = 300;

interface ToolbarProps {
  what: string;
  placeholder: string;
  ask: PageAsk;
  onAsk: (ask: PageAsk) => void;
}

const onOff = (value: string): boolean | null => (value === '' ? null : value === 'true');

export function Toolbar({ what, placeholder, ask, onAsk }: ToolbarProps) {
  const [text, setText] = useState(ask.query);

  // Ask once typing pauses, from the first page.
  useEffect(() => {
    if (text === ask.query) return;
    const timer = setTimeout(() => onAsk({ ...ask, query: text, offset: 0 }), SEARCH_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text, ask, onAsk]);

  const set = (change: Partial<PageAsk>) => onAsk({ ...ask, ...change, offset: 0 });

  return (
    <div
      className="mt-4 grid gap-2 sm:grid-cols-[1fr_auto_auto_auto]"
      role="search"
      aria-label={`Search ${what}`}
    >
      <label className="relative">
        <span className="sr-only">Search {what}</span>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-3.5 left-3 size-4 text-ink-3"
        />
        <input
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          className={`${field} w-full pl-9`}
        />
      </label>
      <select
        aria-label={`Show ${what} that are`}
        value={ask.enabled === null ? '' : String(ask.enabled)}
        onChange={(e) => set({ enabled: onOff(e.target.value) })}
        className={field}
      >
        <option value="">On and off</option>
        <option value="true">On</option>
        <option value="false">Off</option>
      </select>
      <select
        aria-label={`Show ${what} of the kind`}
        value={ask.phrase === null ? '' : String(ask.phrase)}
        onChange={(e) => set({ phrase: onOff(e.target.value) })}
        className={field}
      >
        <option value="">Words and phrases</option>
        <option value="false">Words</option>
        <option value="true">Phrases</option>
      </select>
      <select
        aria-label={`Order ${what} by`}
        value={ask.sort}
        onChange={(e) => set({ sort: e.target.value as Sort })}
        className={field}
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface PagerProps {
  what: string;
  ask: PageAsk;
  onAsk: (ask: PageAsk) => void;
  total: number;
  loading: boolean;
}

export function Pager({ what, ask, onAsk, total, loading }: PagerProps) {
  const pages = Math.max(1, Math.ceil(total / ask.limit));
  const page = Math.floor(ask.offset / ask.limit) + 1;

  // After removals the page may be past the end: go to the last one there is.
  useEffect(() => {
    if (total > 0 && ask.offset >= total) onAsk({ ...ask, offset: (pages - 1) * ask.limit });
  }, [total, ask, pages, onAsk]);

  const go = (to: number) => onAsk({ ...ask, offset: (to - 1) * ask.limit });
  const first = total === 0 ? 0 : ask.offset + 1;
  const last = Math.min(ask.offset + ask.limit, total);

  return (
    <nav
      aria-label={`Pages of ${what}`}
      className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-2"
    >
      <p role="status" aria-live="polite" aria-busy={loading}>
        {total === 0 ? 'Nothing to show' : `${first}–${last} of ${total}`}
      </p>
      <div className="flex items-center gap-2">
        <label className="flex items-center gap-2">
          Rows
          <select
            aria-label={`${what} per page`}
            value={ask.limit}
            onChange={(e) => onAsk({ ...ask, limit: Number(e.target.value), offset: 0 })}
            className={`${field} min-h-9`}
          >
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Previous page"
          disabled={page <= 1}
          onClick={() => go(page - 1)}
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
        </Button>
        <span className="tabular-nums">
          Page {page} of {pages}
        </span>
        <Button
          variant="ghost"
          size="sm"
          aria-label="Next page"
          disabled={page >= pages}
          onClick={() => go(page + 1)}
        >
          <ChevronRight aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </nav>
  );
}
