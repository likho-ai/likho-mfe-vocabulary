/**
 * One page of the glossary or the spellings, searched, filtered and sorted by likho-api: the
 * browser holds only the rows on screen and the total, however large the vocabulary grows.
 *
 * The queries live here until @likho-ai/web-sdk carries them. Their keys start with the SDK's
 * ['glossary'] and ['spellings'], so its add, change, remove and import hooks refresh the pages.
 */
import { useLikho, type GlossaryTerm, type Spelling } from '@likho-ai/web-sdk';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { parse, type DocumentNode } from 'graphql';

/** The shape LikhoClient.request reads the result and variable types from. */
interface Typed<Result, Variables> extends DocumentNode {
  __apiType?: (variables: Variables) => Result;
}

export type Sort = 'MOST_USED' | 'RECENT' | 'A_TO_Z' | 'NEWEST';

export const SORTS: { value: Sort; label: string }[] = [
  { value: 'MOST_USED', label: 'Most used' },
  { value: 'RECENT', label: 'Recently used' },
  { value: 'A_TO_Z', label: 'A to Z' },
  { value: 'NEWEST', label: 'Newest' },
];

export const PAGE_SIZES = [25, 50, 100] as const;

/** What the person asked to see. */
export interface PageAsk {
  query: string;
  /** null: on and off. */
  enabled: boolean | null;
  /** null: words and phrases. */
  phrase: boolean | null;
  sort: Sort;
  offset: number;
  limit: number;
}

export const firstPage: PageAsk = {
  query: '',
  enabled: null,
  phrase: null,
  sort: 'MOST_USED',
  offset: 0,
  limit: 25,
};

/** Whether the person narrowed the list: an empty page then means "nothing matches", not "none yet". */
export const isFiltered = (ask: PageAsk) =>
  ask.query.trim() !== '' || ask.enabled !== null || ask.phrase !== null;

export interface Page<T> {
  items: T[];
  total: number;
  offset: number;
  limit: number;
}

interface Variables {
  filter: { query?: string; enabled?: boolean; phrase?: boolean };
  sort: Sort;
  offset: number;
  limit: number;
}

const GlossaryPageQuery = parse(`
  query GlossaryPage($filter: VocabularyFilter, $sort: VocabularySort, $offset: Int, $limit: Int) {
    glossaryPage(filter: $filter, sort: $sort, offset: $offset, limit: $limit) {
      items { id term language enabled note isPhrase heard lastHeardAt }
      total
      offset
      limit
    }
  }
`) as Typed<{ glossaryPage: Page<GlossaryTerm> }, Variables>;

const SpellingsPageQuery = parse(`
  query SpellingsPage($filter: VocabularyFilter, $sort: VocabularySort, $offset: Int, $limit: Int) {
    spellingsPage(filter: $filter, sort: $sort, offset: $offset, limit: $limit) {
      items {
        id source target isPhrase enabled applied lastAppliedAt
        examples { recordingId segmentIndex before after heardAt }
      }
      total
      offset
      limit
    }
  }
`) as Typed<{ spellingsPage: Page<Spelling> }, Variables>;

function variables(ask: PageAsk): Variables {
  const filter: Variables['filter'] = {};
  if (ask.query.trim()) filter.query = ask.query.trim();
  if (ask.enabled !== null) filter.enabled = ask.enabled;
  if (ask.phrase !== null) filter.phrase = ask.phrase;
  return { filter, sort: ask.sort, offset: ask.offset, limit: ask.limit };
}

export function useGlossaryPage(ask: PageAsk) {
  const client = useLikho();
  const vars = variables(ask);
  return useQuery({
    queryKey: ['glossary', 'page', vars],
    queryFn: async () => (await client.request(GlossaryPageQuery, vars)).glossaryPage,
    // The rows on screen stay while the next page or search loads.
    placeholderData: keepPreviousData,
  });
}

export function useSpellingsPage(ask: PageAsk) {
  const client = useLikho();
  const vars = variables(ask);
  return useQuery({
    queryKey: ['spellings', 'page', vars],
    queryFn: async () => (await client.request(SpellingsPageQuery, vars)).spellingsPage,
    placeholderData: keepPreviousData,
  });
}
