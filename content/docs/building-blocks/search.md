+++
title = "Search"
description = "Product search: Postgres full-text and trigrams first, when to add a search engine, keeping it in sync, relevance, tenant filtering, hybrid search and quality."
category = "Building Blocks"
part = "Records & Rules"
order = 458
tags = ["architecture", "search", "postgres", "full-text", "relevance", "vector-search"]
+++

Every product grows a search box: customers by name, orders by number, products by description, help articles by question. It looks like one feature and is several: matching words despite their endings, forgiving typos, ranking the right result first, facets, suggestions while typing, and never showing one tenant's records to another.

Teams fail at both ends. One team ships `ILIKE '%term%'` on a large table and gets slow, unranked search. Another stands up a search cluster on day one, then spends a year keeping it in sync and explaining why a record created a second ago doesn't show up. My default: **start with PostgreSQL full-text search and trigrams, move to a dedicated engine when you can name the feature or load Postgres can't give you, and treat the index as a derived copy you can rebuild any time.**

This chapter is the backend; the API shape of a search parameter (`q`, kept apart from exact filters) is in [Filtering & Sorting](/docs/requests/filtering-and-sorting#search).

## Start in Postgres

PostgreSQL full-text search parses text into normalized lexemes (a `tsvector`) and the query into a `tsquery`, and matches them with `@@`. It stems by language, drops stop words, supports phrases and prefixes, ranks, and indexes it all with GIN. That covers most search boxes over a product's own records.

```sql
ALTER TABLE articles ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(summary, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(body, '')), 'D')
  ) STORED;

CREATE INDEX CONCURRENTLY articles_search_vector_idx ON articles USING GIN (search_vector);

SELECT id, title, ts_rank_cd(search_vector, query, 32) AS rank
  FROM articles, websearch_to_tsquery('english', $2) AS query
 WHERE tenant_id = $1
   AND search_vector @@ query
 ORDER BY rank DESC, id
 LIMIT 20;
```

- **A stored generated column** keeps the vector in step with the row without application code. Queries needn't repeat the text search configuration to use its index, and matches don't recompute `to_tsvector`. An expression index is simpler and smaller; either works.
- **Name the configuration** (`'english'`) everywhere. An expression index can only use two-argument `to_tsvector`, and a query relying on `default_text_search_config` won't use it.
- **Weights carry field importance.** `setweight` labels lexemes `A` to `D` (the docs' example is "title versus body"), and ranking weights them `{0.1, 0.2, 0.4, 1.0}` for `D` to `A` by default.
- **`websearch_to_tsquery` for user input.** It takes search-engine syntax (quoted phrases, `or`, `-` to exclude) and "will never raise syntax errors," so raw input can go straight in.
- **`ts_rank_cd` rewards terms near each other;** `ts_rank` counts frequency. Ranking "can be expensive since it requires consulting the `tsvector` of each matching document," so rank inside a filtered set (one tenant, one record type), not the whole table.
- **Snippets cost more than search.** `ts_headline` "uses the original document, not a `tsvector` summary, so it can be slow," and its output isn't safe unescaped. Generate snippets only for the 20 results shown, and escape them.

**Language is per field.** English stemming over German text produces nonsense lexemes. Store the language with the record and index with a configuration per language (Postgres can take it from a column, if queries use the same column), or use `simple`, which lowercases without stemming, for non-prose fields: names, codes, tags.

## Fuzzy Matching With Trigrams

Full-text search matches words. It won't find "Jonh" for "John," "acme" inside "acmecorp," or an order number from its middle digits, which are the searches people type most into admin tools and pickers. `pg_trgm` covers them.

```sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE INDEX CONCURRENTLY customers_name_trgm_idx ON customers USING GIN (name gin_trgm_ops);

-- typo-tolerant name lookup, best match first
SELECT id, name, similarity(name, $2) AS score
  FROM customers
 WHERE tenant_id = $1 AND name % $2
 ORDER BY score DESC, id
 LIMIT 10;

-- substring match that uses the same index
SELECT id, name FROM customers WHERE tenant_id = $1 AND name ILIKE '%' || $2 || '%';
```

A trigram is three consecutive characters; similarity is the share of trigrams two strings share, 0 to 1, and `%` matches above `pg_trgm.similarity_threshold` (default 0.3). The same GIN or GiST index serves unanchored `LIKE`, `ILIKE` and regular expressions. For a short query against part of a longer string, `word_similarity` and its operators (default threshold 0.6) fit better.

My split: full-text for prose (articles, descriptions, notes), trigrams for short identifying strings (names, emails, SKUs, addresses, reference numbers), both when a box searches both. Exact identifiers (a full email or order number) get a B-tree lookup first, because an exact match should always rank top.

## When to Move to a Search Engine

A dedicated engine earns its place when you can point to one of these:

- **Relevance features Postgres lacks:** typo tolerance across prose, synonyms managed by non-engineers, analyzers beyond stemming, scoring with popularity or recency, "did you mean," learning to rank.
- **Facets at volume.** Counts per brand, size, price band and color over millions of matches on every keystroke are expensive in SQL and core to an engine.
- **Search load that competes with transactions,** measured, not guessed ([Performance](/docs/database/performance#measure-first)). A read replica for search comes before a new system.
- **Search across sources** that don't share a database: several services, documents, help content.

| Engine | Shape | Fits |
| --- | --- | --- |
| **OpenSearch / Elasticsearch** | Distributed Lucene indexes, BM25 by default, analyzers, aggregations, vector search, aliases | Large corpora, complex relevance, logs and analytics on the same cluster, teams who'll tune it |
| **Typesense** | Single binary that "stores the entire search index in-memory and a copy of the raw data on disk" | Product and catalog search with typo tolerance by default, sized by RAM |
| **Meilisearch** | Single binary with typo tolerance, facets and ranking rules configured, not coded | Instant search for apps and sites, small teams |

When Postgres runs out, my default is managed OpenSearch or Elasticsearch for anything large or relevance-heavy, and Typesense or Meilisearch for fast, typo-tolerant search over a catalog that fits comfortably in memory. Either way, the database stays the source of truth.

## Keeping the Index in Sync

An external index is a derived copy, like a cache; the hard problems are all about keeping it honest.

- **Changes reach the index through the outbox or change data capture,** never a second write in the request handler. A dual write loses updates when the second call fails and misorders them when requests race. Write an outbox row in the same transaction, or stream the change log, and let an indexer apply it ([Events & Messaging](/docs/architecture/events#the-transactional-outbox)).
- **The indexer reads current state, not the event payload.** On any change, reload the record (with joins, custom fields and permissions) and write the whole document. Duplicate or out-of-order events then converge on the latest state, and only the indexer knows the document's shape. Use the row's `version` as the engine's external version where supported, so a stale write can't overwrite a newer one.
- **Deletes are changes too.** Soft-deleted, merged or tenant-erased records must leave the index; a document still searchable after an erasure request is a privacy incident, not sync lag ([Data Retention](/docs/building-blocks/data-retention#erasure-requests)).
- **Full reindex is routine.** Mapping changes, analyzer changes and drift recovery all mean rebuilding. Build a new index (`articles_v8`) from the database while the old one serves, replay changes that arrived meanwhile, then point the alias at it. Elasticsearch's aliases API does the remove and add "in a single atomic operation," so the application only queries `articles` and never sees a half-built index.
- **Reconcile.** A nightly job compares counts and a sample of versions per tenant between database and index, and alerts on drift. Drift means some write path skipped the outbox.

**Consistency is eventual, so design screens for it.** Elasticsearch refreshes every second by default (only for indexes searched in the last 30 seconds), so a document is searchable "within 1 second" at best, plus the indexer's lag. A user who creates a record and lands on a list should see it: render that list from the database, or insert the record into results on the client, rather than forcing a refresh on every write.

## Relevance

Users judge search by result order. The defaults are good; the work is in fields and words.

- **BM25 is the baseline,** the default similarity in Elasticsearch and OpenSearch: saturating term frequency (`k1`, default 1.2) and length normalization (`b`, default 0.75), so ten mentions aren't ten times better and a match in a short field counts more. Leave the parameters alone until you have judgments to tune against (below).
- **Boost fields, not documents.** A title or SKU match outranks a body match; a name match outranks a notes match. Exact identifier matches rank above everything.
- **Analyzers per field and language.** An analyzer is character filters, one tokenizer and token filters (lowercasing, stop words, stemming, synonyms). Prose gets a language analyzer; names, codes and emails get a keyword or lightly normalized analyzer, because stemming "Waters" to "water" is a bug in a name. Normalize Unicode the same way at index and query time so accented and unaccented spellings meet.
- **Synonyms at search time.** Elastic recommends search-time synonyms "because you can update your synonym sets without reindexing." Keep synonym sets as data owned by the catalog owner, with one-way rules (`i-pod, i pod => ipod`) for spellings and equivalence rules for true synonyms.
- **Typo tolerance with limits.** Meilisearch's defaults are a good model: one typo from five characters, two from nine, none on excluded words or attributes. Turn it off for identifiers, where a near miss is a different order.
- **Business signals last.** Popularity, stock, recency or margin can break ties among relevant results. Mixed in too strongly, they bury what the person typed.

## Facets and Filters

Filters narrow; facets show how matches distribute so a person can narrow further. Both are exact, not scored: `status = open` is yes or no, applied before ranking, and an engine caches it apart from the scored query ([Filtering & Sorting](/docs/requests/filtering-and-sorting#filtering) for the parameter shape).

- **Index facet fields as keywords** with stable values (option keys, not display labels), mapped to labels for display, as with custom-field options ([Custom Fields](/docs/building-blocks/custom-fields#types-and-option-lists)).
- **Counts reflect the other selected filters,** not their own facet: choosing "red" shouldn't make "blue" show zero. Engines call these post filters or disjunctive facets; in SQL it's one count query per facet with its own filter removed.
- **Price and date facets are ranges** defined as buckets in configuration, not computed from results, so they don't jump between queries.
- **Results paginate with a cursor or capped depth.** Ranked results shift as data changes, and engines limit deep paging; offer the first few hundred and better filters, not page 400 ([Pagination](/docs/requests/pagination#cursors-by-default)).

## Autocomplete

Suggestions while typing are a different query: prefix matching on a few short fields, on a tight latency budget, many times per search.

- **A separate endpoint with its own index or fields,** built for prefixes: edge n-grams or a completion structure in an engine, `tsquery` prefix matching (`'acm':*`) or trigrams in Postgres.
- **Suggest things, not just strings.** "Acme Corp (customer)" and "ACME-1042 (order)" go straight to the record; plain completions go to the results page.
- **Debounce on the client and cancel stale requests,** so a fast typist doesn't see suggestions for "ac" after those for "acme."
- **Same tenant and permission filters as search.** Autocomplete leaks as readily as full search, faster.

## Tenants and Permissions in Results

A search index copies every tenant's data outside row-level security, so isolation must be rebuilt there ([Multi-Tenancy](/docs/architecture/multi-tenancy#tenant-id-everywhere)).

- **The search layer adds the tenant filter, never the caller.** One function builds every query and adds `tenant_id` from the authenticated context, as the database layer does. A test sends a query with no tenant context and expects a refusal, not every tenant's results.
- **Shared index with a tenant field by default;** per-tenant indexes only for a few very large tenants or contractual isolation. Thousands of small indexes cost more in cluster overhead than they buy.
- **Authorization filters go into the query, before ranking.** Index the fields that decide visibility (owner, team, region, a restricted flag, allowed groups) and filter on them ([Authorization](/docs/security/authorization#where-checks-belong)). Filtering after the engine returns breaks counts and pagination, and facet counts themselves disclose what exists: "3 results in Legal" is a leak if the user can open none of them.
- **Recheck on open.** The index lags permission changes by seconds or minutes. The record page checks authorization against the database, so a stale index can at most show a title.
- **Permission changes reindex** what they affect: moving a record to a restricted team, or removing someone from a group whose access is indexed. Group-based visibility is cheaper to index as group IDs than user IDs.

## Semantic and Hybrid Search

Keyword search finds what was typed; vector search finds what was meant. An embedding model turns text into a vector, and nearest neighbors are semantically similar even with no word in common: "laptop won't turn on" finds "notebook doesn't power up." It's weak exactly where keyword search is strong: names, codes, rare terms, exact phrases. So the strong default is both.

**pgvector keeps it in Postgres.** It adds a `vector` type and two approximate indexes. HNSW "has better query performance than IVFFlat (in terms of speed-recall tradeoff)" but builds slower and uses more memory; IVFFlat builds faster and needs data in the table first. Indexes cover up to 2,000 dimensions (`halfvec` up to 4,000). Two traps:

- **Filters apply after the approximate scan.** With the default `hnsw.ef_search` of 40, a filter matching 10% of rows leaves about 4 matches from a plain approximate scan. Iterative index scans keep scanning until enough rows match; pgvector 1.0 (December 2026) enables them by default for HNSW, and earlier versions need them turned on ([pgvector changelog](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md)). For many tenants, partition and index per tenant so filters don't starve results ([Retrieval & Embeddings](/docs/building-blocks/retrieval-and-embeddings)).
- **Embeddings are derived data with a model version.** A new embedding model means re-embedding everything into a new column or index and switching over, like a reindex.

**Hybrid search runs both queries and fuses the rankings.** BM25 scores and cosine distances aren't comparable, so fuse by rank. Reciprocal rank fusion gives each document the sum of `1 / (k + rank)` over the lists it appears in, `k` defaulting to 60 in Elasticsearch; pgvector's docs recommend it (or a cross-encoder) for combining with full-text search:

```go tab="Go"
// Fuse merges ranked lists of IDs by reciprocal rank fusion. Each list is best
// first; k dampens the weight of top ranks (60 is the common default).
func Fuse(k float64, lists ...[]string) []string {
	scores := map[string]float64{}
	for _, list := range lists {
		for i, id := range list {
			scores[id] += 1 / (k + float64(i+1))
		}
	}
	ids := make([]string, 0, len(scores))
	for id := range scores {
		ids = append(ids, id)
	}
	sort.Slice(ids, func(a, b int) bool {
		if scores[ids[a]] != scores[ids[b]] {
			return scores[ids[a]] > scores[ids[b]]
		}
		return ids[a] < ids[b] // stable order for ties
	})
	return ids
}
```

```rust tab="Rust"
/// Merges ranked lists of IDs by reciprocal rank fusion. Each list is best
/// first; `k` dampens the weight of top ranks (60 is the common default).
pub fn fuse(k: f64, lists: &[Vec<String>]) -> Vec<String> {
    let mut scores: HashMap<&str, f64> = HashMap::new();
    for list in lists {
        for (i, id) in list.iter().enumerate() {
            *scores.entry(id.as_str()).or_default() += 1.0 / (k + (i + 1) as f64);
        }
    }
    let mut ids: Vec<(&str, f64)> = scores.into_iter().collect();
    ids.sort_by(|a, b| b.1.total_cmp(&a.1).then_with(|| a.0.cmp(b.0))); // stable order for ties
    ids.into_iter().map(|(id, _)| id.to_string()).collect()
}
```

Fetch more candidates from each side than you'll show (100 each for a page of 20), apply tenant and permission filters inside both queries, then fuse. Measure before and after: hybrid search is a relevance change like any other.

## Measuring Search Quality

Unmeasured search quality drifts, and complaints arrive as unactionable "search is bad." Measure both ways:

- **Online, from real queries.** Log each search (query, filters, result count, IDs shown, latency) and each click with its position. Track three numbers, as Algolia's analytics do: the **zero-result rate** (searches with no results), **click-through rate** (searches with at least one click) and **click position** (where people click; lower is better). Read the top zero-result queries weekly; they list missing synonyms, missing content and typos you don't tolerate.
- **Offline, from judgments.** Keep real queries with graded relevance judgments, and score every relevance change against them before it ships. Elasticsearch's ranking evaluation API computes the standard metrics: precision and recall at k, mean reciprocal rank, discounted cumulative gain (normalized as nDCG) and expected reciprocal rank. A few hundred queries, refreshed from the logs, catch most regressions.
- **Search logs are personal data.** People type names, emails and worse into search boxes. Retain query logs on a schedule, keep them out of general analytics, and aggregate before sharing ([Data Retention](/docs/building-blocks/data-retention#retention-windows)).

## Checklist

- Postgres first: a weighted, generated `tsvector` with GIN for prose, `pg_trgm` for names and identifiers, exact lookups for exact identifiers.
- The text search configuration is named everywhere, per field and language; non-prose fields don't stem.
- A search engine arrives for a named feature or measured load, and the database stays the source of truth.
- The index is fed by the outbox or CDC, documents are rebuilt from current state with a version, deletes and erasures propagate, and full reindexes swap an alias.
- Screens tolerate seconds of index lag; the record page reads the database.
- Relevance: BM25 defaults, field boosts, analyzers per field, search-time synonyms as data, typo tolerance off for identifiers.
- Facets use stable keys and count against the other filters; deep paging is capped.
- Autocomplete is its own endpoint with the same tenant and permission filters.
- Tenant and authorization filters are added by one query builder, inside the query, before ranking and counts.
- Hybrid search fuses keyword and vector rankings with reciprocal rank fusion, with filters inside both queries.
- Zero-result rate, click-through and click position are tracked online; relevance changes are scored offline against judgments.

## References

**Reference**

- [PostgreSQL: Controlling Text Search](https://www.postgresql.org/docs/current/textsearch-controls.html), `setweight`, `ts_rank` and `ts_rank_cd`, default weights, `websearch_to_tsquery`, and the cost of ranking and `ts_headline`
- [PostgreSQL: Tables and Indexes (text search)](https://www.postgresql.org/docs/current/textsearch-tables.html), generated `tsvector` columns vs expression indexes, and naming the configuration
- [PostgreSQL: pg_trgm](https://www.postgresql.org/docs/current/pgtrgm.html), trigram similarity, the 0.3 and 0.6 default thresholds, and index support for `LIKE`, `ILIKE` and regular expressions
- [pgvector](https://github.com/pgvector/pgvector), HNSW vs IVFFlat, dimension limits, filtering with approximate indexes, and hybrid search with reciprocal rank fusion
- [Elasticsearch: Similarity settings](https://www.elastic.co/docs/reference/elasticsearch/index-settings/similarity), BM25 as the default with `k1` 1.2 and `b` 0.75
- [Elasticsearch: Anatomy of an analyzer](https://www.elastic.co/docs/manage-data/data-store/text-analysis/anatomy-of-an-analyzer), character filters, tokenizers and token filters
- [Elasticsearch: Search with synonyms](https://www.elastic.co/docs/solutions/search/full-text/search-with-synonyms), explicit and equivalent rules, and why search-time synonyms are recommended
- [Elasticsearch: Aliases](https://www.elastic.co/docs/manage-data/data-store/aliases), swapping an alias between indexes in one atomic request
- [Elasticsearch: Near real-time search](https://www.elastic.co/docs/manage-data/data-store/near-real-time-search), the one-second refresh and the 30-second search condition
- [Elasticsearch: Reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion), the RRF formula and the default rank constant of 60
- [Elasticsearch: Ranking evaluation API](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/search-rank-eval), offline judgments with precision, recall, MRR, DCG and ERR

**In practice**

- [Typesense: System requirements](https://typesense.org/docs/guide/system-requirements.html), the whole index in memory and RAM sized by the data
- [Meilisearch: Typo tolerance settings](https://www.meilisearch.com/docs/learn/relevancy/typo_tolerance_settings), one typo from five characters, two from nine, and disabling it on words and attributes
- [Algolia: Search analytics metrics](https://www.algolia.com/doc/guides/search-analytics/concepts/metrics/), no-results rate, click-through rate, conversion rate and click position
