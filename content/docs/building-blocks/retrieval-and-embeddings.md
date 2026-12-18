+++
title = "Retrieval & Embeddings"
nav_title = "Retrieval"
description = "When retrieval beats long context, pgvector with hybrid search first, chunking, embedding versions, ANN recall, reranking, permissions, deletion and cost."
category = "Building Blocks"
order = 473
tags = ["architecture", "ai", "llm", "rag", "embeddings", "vector-search", "postgres"]
+++

Retrieval-augmented generation puts the right pieces of your data into a model's context when it answers. The 2020 paper that named it paired a model's "parametric memory" with "a dense vector index of Wikipedia" as non-parametric memory, and named "providing provenance for their decisions and updating their world knowledge" as open problems a retriever helps with. Those are still the reasons: answers that cite sources, over data that changed this morning.

[LLM Features](/docs/building-blocks/llm-features#retrieval) covers the feature side: skip retrieval for small corpora, chunk on structure, search hybrid, put permissions in the query, verify citations. [Search](/docs/building-blocks/search#semantic-and-hybrid-search) covers vector search in product search and rank fusion. This chapter is the store and pipeline under both: where vectors live, which model made them, how good the index is, who may see results, and how it forgets.

My default: **start with Postgres, pgvector and full-text search in the database you already run, search hybrid from day one, store the embedding model with every vector, measure retrieval separately from answers, and treat every embedding as a copy of the text it came from.** A dedicated vector database comes later, for a load or feature you can name.

## When Retrieval Is the Right Tool

Three ways to get knowledge into an answer, for different problems.

| Approach | Fits | Doesn't fit |
| --- | --- | --- |
| **Long context** (put the whole corpus in the prompt) | A corpus that fits, changes rarely and is the same for every user: a help center, a policy manual | Large corpora, per-user permissions, anything where cost per call matters more than simplicity |
| **Retrieval** | Large or growing corpora, per-tenant and per-user data, content that changes daily, answers that must cite sources | Questions that need the whole corpus at once ("summarize every contract"), which are batch jobs, not retrieval |
| **Fine-tuning** | Format, tone and task behavior the prompt can't hold reliably | Facts, anything per tenant, anything that changes, anything you might have to delete |

- **Long context first when it fits.** Per Anthropic, a knowledge base "smaller than 200,000 tokens (about 500 pages of material)" can go in the prompt whole, with prompt caching keeping it affordable ([LLM Features](/docs/building-blocks/llm-features#cost) covers caching). No index, no pipeline, no recall to measure.
- **Fine-tuning changes behavior, not knowledge you can govern.** OpenAI describes fine-tuning as a way to "consistently format responses in a certain way or handle novel inputs," while the prompt is where "data from private databases or current, up-to-the-minute information" goes. A fact in the weights can't be filtered per user, cited, or removed for one customer without retraining. I fine-tune for shape, never content.
- **Retrieval is the default for product data.** Customer documents, tickets, contracts and knowledge bases are per tenant, permissioned, edited and deleted. Only retrieval keeps those properties at answer time.

## Start in Postgres

Most products already run Postgres, and [Search](/docs/building-blocks/search#start-in-postgres) already puts keyword search there. pgvector adds a `vector` type, distance operators (`<->` L2, `<#>` negative inner product, `<=>` cosine) and approximate indexes, so chunks, embeddings, full-text vectors and permissions share one database, one backup, one set of [row-level security](/docs/architecture/multi-tenancy#enforce-it-in-the-database) policies, and one transaction when a document is deleted.

```sql
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE chunks (
  id            uuid PRIMARY KEY,
  tenant_id     uuid NOT NULL,
  document_id   uuid NOT NULL REFERENCES documents (id) ON DELETE CASCADE,
  reader_groups uuid[] NOT NULL,   -- copied from the document; a permission change rewrites it
  title_path    text NOT NULL,     -- 'Billing > Refunds > Annual plans'
  content       text NOT NULL,
  content_hash  bytea NOT NULL,    -- unchanged text is never re-embedded
  source        text NOT NULL,     -- where it was ingested from, for trust and purges
  search_vector tsvector GENERATED ALWAYS AS (
    to_tsvector('english', title_path || ' ' || content)
  ) STORED
);

CREATE TABLE chunk_embeddings (
  chunk_id      uuid NOT NULL REFERENCES chunks (id) ON DELETE CASCADE,
  model         text NOT NULL,     -- 'voyage-4/1024': model and dimensions, never implied
  tenant_id     uuid NOT NULL,
  reader_groups uuid[] NOT NULL,
  embedding     vector NOT NULL,   -- no fixed size, so two models can coexist
  PRIMARY KEY (chunk_id, model)
);

CREATE INDEX chunks_search_vector_idx ON chunks USING gin (search_vector);

-- one approximate index per model, over that model's rows only
CREATE INDEX CONCURRENTLY chunk_embeddings_voyage4_idx ON chunk_embeddings
  USING hnsw ((embedding::vector(1024)) vector_cosine_ops)
  WHERE model = 'voyage-4/1024';
```

- **The model is a column, not an assumption.** A sizeless `vector` column can hold mixed dimensions, but "you can only create indexes on rows with the same number of dimensions (using expression and partial indexing)," exactly the shape a model migration needs: one partial index per model, built while the old one serves.
- **Tenant and permission columns sit on the indexed table,** so the vector query filters without a join (below).
- **Dimension limits shape model choice.** pgvector indexes `vector` up to 2,000 dimensions and `halfvec` up to 4,000. OpenAI's `text-embedding-3-large` defaults to 3,072, so it needs a `halfvec` index or a shorter output (next sections).
- **Storage is predictable.** A `vector` takes `4 * dimensions + 8` bytes, a `halfvec` `2 * dimensions + 8`. A million 1,024-dimension chunks is about 4.1 GB as `vector` and 2.1 GB as `halfvec`, before the index. pgvector advises: "use the `halfvec` type instead of `vector` for a smaller working set."

**When to leave Postgres.** Same test as [Search](/docs/building-blocks/search#when-to-move-to-a-search-engine): a measured load competing with transactions (try a read replica first), an index that won't fit in memory after `halfvec` and quantization, or retrieval across sources that don't share a database. The dedicated store is then a derived copy fed by the outbox, under Search's [sync rules](/docs/building-blocks/search#keeping-the-index-in-sync), permissions and deletes included.

## Chunking

A chunk is the unit embedded, retrieved, cited and deleted; its boundaries decide what the model sees.

- **Split on structure.** Headings, sections, paragraphs, list items, table rows with their header. Fixed character windows cut sentences and tables in half. Anthropic notes chunk size, boundaries and overlap "can affect retrieval performance": measure your choices rather than copying a number.
- **Keep the context the chunk lost.** A paragraph saying "this doesn't apply to annual plans" means nothing alone. Store the title path with every chunk and embed it with the text. Contextual retrieval goes further: a model writes a short description of where the chunk sits, usually 50 to 100 tokens, prepended before embedding and keyword indexing. Anthropic put the one-time cost at "$1.02 per million document tokens" with prompt caching, under its assumed chunk and document sizes; price it for your corpus.
- **Fit the model's input limit.** OpenAI's embedding models take 8,192 input tokens, `gemini-embedding-001` 2,048 and Voyage's current models 32,000. Chunk below the smallest limit of any model you might migrate to, so nothing depends on how an API handles overlong input.
- **Keep offsets to the source.** Document ID, position and character range, so a citation opens the exact passage and a changed paragraph re-embeds alone. A per-chunk content hash lets re-ingestion skip unchanged text.
- **Index what people ask about, not everything.** Boilerplate (navigation, footers, repeated legal notices) crowds out real matches in keyword and vector results. Strip it at ingestion.

## Choosing an Embedding Model

The model decides what "similar" means. Pick it as [LLM Features](/docs/building-blocks/llm-features#choosing-and-routing-models) picks a generation model: on your eval set, not a leaderboard.

- **Use the MTEB leaderboard as a shortlist.** The benchmark spans "8 embedding tasks covering a total of 58 datasets and 112 languages," and its authors found "no particular text embedding method dominates across all tasks." Filter to retrieval tasks and your languages, take three candidates, and run them on your labelled set (below).
- **Queries and documents are embedded differently.** Cohere requires `input_type` (`search_query` for queries, `search_document` for passages). Voyage's `input_type` prepends a retrieval prompt ("Represent the query for retrieving supporting documents:"). `gemini-embedding-001` takes a `task_type` (`RETRIEVAL_QUERY`, `RETRIEVAL_DOCUMENT`), while `gemini-embedding-2` takes task instructions in the prompt. Getting this wrong silently lowers recall, so the adapter sets it, not each caller.
- **Shorter vectors are a setting, not a new model.** OpenAI's `dimensions` parameter shortens embeddings by removing numbers "from the end of the sequence"; Voyage's current models offer 256 to 2,048, default 1,024; Gemini defaults to 3,072 and recommends 768, 1,536 or 3,072. Fewer dimensions mean smaller indexes and faster search for some quality loss, which your eval measures.
- **Normalize, and match the operator to the model.** OpenAI's embeddings "are normalized to length 1," so cosine and dot product rank the same. Per Gemini's docs, `gemini-embedding-001` vectors at a non-default size need manual normalization, while `gemini-embedding-2` normalizes truncated dimensions itself. When in doubt, normalize in the adapter, and use the matching pgvector operator class (`vector_cosine_ops` for `<=>`).
- **The provider sees every chunk.** Embedding a corpus sends all of it to the provider, under the same retention terms and processor duties as prompts ([LLM Features](/docs/building-blocks/llm-features#what-goes-to-the-provider)). When data can't leave, self-host an open model.

## Versioning and Re-embedding

Vectors from two models don't share a space. Google: the embedding spaces of `gemini-embedding-001` and `gemini-embedding-2` "are **incompatible**," and upgrading means you "must re-embed all of your existing data." The same holds between any two models, and between two output sizes of one model.

- **Store the model (and dimensions) on every vector,** and record it on every answer with the prompt and index versions ([LLM Features](/docs/building-blocks/llm-features#prompts-are-versioned-code)).
- **The query is embedded with the index's model.** One config value names the active model; the query path embeds with it and filters `WHERE model = ...`. A model-B query against model-A vectors returns confident nonsense with no error.
- **Migrate like a reindex.** Backfill the new model's rows in batches (batch APIs where offered), embed new and changed chunks with both models meanwhile, build the new partial index, run the retrieval eval on both, switch the config, then delete the old rows and index. Search's [alias swap](/docs/building-blocks/search#keeping-the-index-in-sync) is the same pattern.
- **Pin model versions.** A provider alias that moves to a new model changes the space under your stored vectors. Use dated or versioned names where offered.

## Approximate Indexes and Recall

Without an index, pgvector "performs exact nearest neighbor search, which provides perfect recall." An index "trades some recall for speed." You own that setting, so measure it.

| Index | Build | Query | Tuning |
| --- | --- | --- | --- |
| **HNSW** (a "hierarchical set of proximity graphs") | Slower, more memory | "Better query performance than IVFFlat (in terms of speed-recall tradeoff)" | `m` (16 by default), `ef_construction` (64), `hnsw.ef_search` at query time (40) |
| **IVFFlat** (vectors clustered into lists) | Faster, less memory; build after data is loaded | Lower | `lists` (start at `rows / 1000` up to 1M rows, `sqrt(rows)` above), `ivfflat.probes` (defaults to `sqrt(lists)` since 1.0) |

My default is HNSW: retrieval is read-heavy and recall per millisecond is what users feel.

- **Raise `ef_search` per query, not globally.** `SET LOCAL hnsw.ef_search = 100` in the transaction trades latency for recall where needed.
- **Filters apply to what the scan finds.** Approximate indexes filter after the scan, so a tenant filter matching a small share of rows can starve results. Iterative index scans keep scanning until enough rows pass; added in 0.8.0, and pgvector 1.0 (December 8, 2026) "enables iterative index scans by default for HNSW," in `strict_order` mode. Scans stop at `hnsw.max_scan_tuples` (20,000 by default) or a memory limit, so a heavily filtered query can still return fewer than `LIMIT` rows. Before 1.0, turn it on.
- **Isolate large tenants physically.** pgvector: "If filtering by only a few distinct values, consider partial indexing," and "For tenant isolation, use list partitioning or separate tables." A partition per large tenant gets its own index, so its scan never wades through other tenants' vectors.
- **Distance thresholds go outside the scan.** The 1.0 upgrade notes warn iterative scans "can cause a performance regression for queries with a distance filter," and recommend a materialized CTE with the distance filter outside it.
- **Measure index recall directly.** Run sample real queries with the index and with an exact scan (`SET LOCAL enable_indexscan = off`), and compare the top k. That separates what the index loses from what the model and chunking lose.
- **Quantize at scale.** `halfvec` halves storage; pgvector recommends "binary quantization with re-ranking to keep indexes in-memory at scale": an approximate pass over bit vectors, then exact distances over the candidates. HNSW builds are "significantly faster when the graph fits into `maintenance_work_mem`," so size that setting for the build.

## Hybrid Retrieval and Reranking

Embeddings blur what users paste into questions: error codes, SKUs, names, clause numbers. Keyword search catches them. Anthropic found contextual embeddings alone cut the top-20 retrieval failure rate by 35%; adding contextual BM25 made the cut 49%, and reranking on top 67%. Run both, fuse by rank, rerank the fused list.

Postgres full-text ranking isn't BM25 (`ts_rank` "ranks vectors based on the frequency of their matching lexemes," `ts_rank_cd` adds proximity), but rank fusion uses only positions, so it fuses cleanly. Elastic says reciprocal rank fusion needs "no tuning," with the rank constant defaulting to 60. One query, both sides filtered, fused in SQL:

```sql
-- $1 tenant, $2 the user's groups, $3 the question, $4 its embedding (active model)
WITH semantic AS (
  SELECT chunk_id, row_number() OVER () AS rank
    FROM (SELECT chunk_id
            FROM chunk_embeddings
           WHERE model = 'voyage-4/1024'
             AND tenant_id = $1 AND reader_groups && $2
           ORDER BY embedding::vector(1024) <=> $4::vector(1024)
           LIMIT 100) AS nearest
),
keyword AS (
  SELECT id AS chunk_id,
         row_number() OVER (ORDER BY ts_rank_cd(search_vector, query) DESC, id) AS rank
    FROM chunks, websearch_to_tsquery('english', $3) AS query
   WHERE tenant_id = $1 AND reader_groups && $2
     AND search_vector @@ query
   ORDER BY rank
   LIMIT 100
)
SELECT chunk_id, sum(1.0 / (60 + rank)) AS score
  FROM (SELECT * FROM semantic UNION ALL SELECT * FROM keyword) AS ranked
 GROUP BY chunk_id
 ORDER BY score DESC, chunk_id
 LIMIT 50;
```

The nearest-neighbor subquery keeps `ORDER BY distance LIMIT` on the indexed expression, which pgvector needs to use the index; ranks are numbered outside it. [Search](/docs/building-blocks/search#semantic-and-hybrid-search) has the same fusion in application code, for when the sides come from different systems.

**Rerank the fused candidates.** A reranker (a cross-encoder) reads the query and each candidate together and scores relevance: more accurate than comparing independent vectors, and far too slow for a whole corpus. It runs on the 50 to 100 fused candidates, and the top 20 or so go to the model.

- **Know the reranker's limits.** Cohere's rerank API truncates each document to `max_tokens_per_doc` (4,096 by default) and recommends "against sending more than 1,000 documents in a single request." Chunks fit; whole documents may not.
- **It costs latency on every question.** Anthropic notes "an inherent trade-off between reranking more chunks for better performance" and reranking fewer for latency and cost. Measure both ends on your eval set to pick the candidate count, and give the reranker the same deadline and fallback as any model call: on timeout, send the fused order.
- **Order the context.** Strongest chunks first, for the position effects [LLM Features](/docs/building-blocks/llm-features#retrieval) cites.

## Evaluating Retrieval

An answer can be wrong because retrieval missed the passage or because the model misread it. Measure them separately, or every fix is a guess. Answer quality is [LLM Features](/docs/building-blocks/llm-features#evals-are-tests)' job; retrieval quality is a search problem with a labelled set.

- **A labelled set of real questions.** A few hundred from logs and support, each with the chunk or document IDs that answer it, labelled by people who know the content. Include questions the corpus can't answer, so "I don't know" has cases to be right on.
- **Recall@k first.** The share of questions with a relevant chunk in the top k, at the k you send to the model. Anthropic reports "1 minus recall@20" as the failure rate. Track MRR or nDCG when order matters ([Search](/docs/building-blocks/search#measuring-search-quality) defines them).
- **Every pipeline change runs the set:** chunking, contextualization, embedding model and size, index parameters, `ef_search`, fusion, reranker, candidate counts. Compare against the exact-search baseline to see what the index itself costs.
- **Online signals:** citations clicked, answers marked unhelpful, "I don't know" rate, questions followed by a manual search for the same thing.

```go tab="Go"
// Case is one labelled query: the chunk IDs a good retriever must return.
type Case struct {
	Query    string
	Relevant []string
}

// RecallAtK is the share of cases whose top k results contain at least one
// relevant chunk, and the mean share of each case's relevant chunks found.
func RecallAtK(cases []Case, retrieve func(query string) []string, k int) (hit, mean float64) {
	if len(cases) == 0 {
		return 0, 0
	}
	for _, c := range cases {
		got := retrieve(c.Query)
		if len(got) > k {
			got = got[:k]
		}
		top := make(map[string]bool, len(got))
		for _, id := range got {
			top[id] = true
		}
		found := 0
		for _, id := range c.Relevant {
			if top[id] {
				found++
			}
		}
		if found > 0 {
			hit++
		}
		if len(c.Relevant) > 0 {
			mean += float64(found) / float64(len(c.Relevant))
		}
	}
	n := float64(len(cases))
	return hit / n, mean / n
}
```

```rust tab="Rust"
/// One labelled query: the chunk IDs a good retriever must return.
pub struct Case {
    pub query: String,
    pub relevant: Vec<String>,
}

/// Returns the share of cases whose top `k` results contain at least one
/// relevant chunk, and the mean share of each case's relevant chunks found.
pub fn recall_at_k(cases: &[Case], retrieve: impl Fn(&str) -> Vec<String>, k: usize) -> (f64, f64) {
    if cases.is_empty() {
        return (0.0, 0.0);
    }
    let (mut hit, mut mean) = (0.0, 0.0);
    for c in cases {
        let got = retrieve(&c.query);
        let top: HashSet<&str> = got.iter().take(k).map(String::as_str).collect();
        let found = c.relevant.iter().filter(|id| top.contains(id.as_str())).count();
        if found > 0 {
            hit += 1.0;
        }
        if !c.relevant.is_empty() {
            mean += found as f64 / c.relevant.len() as f64;
        }
    }
    let n = cases.len() as f64;
    (hit / n, mean / n)
}
```

Questions with no relevant chunk are left out here and graded on the answer side, where the right output is "I don't know."

## Permissions and Tenancy

Once a chunk is in the prompt, it's disclosed: quoted, paraphrased or summarized. So access control happens before retrieval returns, never after generation; filtering or redacting the model's output can't reliably remove what it read. OWASP lists the failure as LLM08, including "context leakage between users or queries" in shared vector stores, and calls for "permission-aware vector and embedding stores" ([AI & LLM Security](/docs/security/ai-security#the-owasp-top-10-for-llm-applications-2025)).

- **Tenant scope from the authenticated context,** added by the retrieval layer, enforced again by row-level security on both tables ([Multi-Tenancy](/docs/architecture/multi-tenancy#enforce-it-in-the-database)). A test retrieving with no tenant set expects an error, not every tenant's chunks.
- **Permission filters inside both queries,** before ranking and `LIMIT`, per [Search](/docs/building-blocks/search#tenants-and-permissions-in-results). Filtering a top-20 list afterwards starves the context and makes recall depend on who's asking.
- **Recheck candidates against the source of truth** before building the prompt. The `reader_groups` copy lags a permission change by however long the rewrite takes; joining the final 20 candidates to the documents' current permissions closes that gap cheaply. That's the advantage of retrieval in the same database.
- **Permission changes rewrite the copies,** in the same transaction where possible, through the outbox otherwise.
- **Agents retrieve as the user.** An agent's retrieval tool carries the user's identity and scope, never a service account that reads everything ([AI Agents in the Product](/docs/building-blocks/ai-agents)).

## Deletion and Retention

An embedding is not an anonymized summary. Morris et al. (EMNLP 2023) showed a method that "is able to recover 92% of 32-token text inputs exactly" from embeddings, and "can recover important personal information (full names) from a dataset of clinical notes." OWASP lists embedding inversion as its own risk. A vector carries the classification of its source text ([Sensitive Data](/docs/security/sensitive-data#classify-every-field)); dropping `content` while keeping vectors doesn't make a store safe to share or keep ([De-identification](/docs/data/de-identification#why-removing-names-isn-t-enough)).

- **Deleting a document deletes its chunks and vectors.** The foreign keys cascade, so one `DELETE` removes text, keyword vector and every model's embedding in one transaction. In an external vector store, the delete flows through the outbox and the reconciliation job checks it.
- **Erasure reaches every derived copy:** chunks, embeddings in each model, contextual descriptions, rerank and answer caches, prompt and retrieval logs, eval sets built from real questions, and backups on their own schedule ([Data Retention](/docs/building-blocks/data-retention#erasure-requests)).
- **Retention follows the source.** A chunk can't outlive its document. Purged tickets take their embeddings with them; a retention job that only knows the `tickets` table leaves a searchable shadow.
- **Vacuum after large deletes.** Deleted rows leave dead index entries until vacuum; pgvector notes "vacuuming can take a while for HNSW indexes" and suggests reindexing first to speed it up.
- **Purge by source.** The `source` column lets you delete everything ingested from one integration, account or time window, which is also the incident response to a poisoned source (next).

## Retrieved Text Is Untrusted Input

Retrieval is how indirect prompt injection reaches a model: a document in a shared drive, a customer ticket, a synced web page. Their instructions arrive looking like data, and no filter reliably tells them apart ([AI & LLM Security](/docs/security/ai-security#prompt-injection-is-unsolved)). A retrieval feature has private data and untrusted content by construction, two legs of the [lethal trifecta](/docs/security/ai-security#the-lethal-trifecta), so the third (a way to send data out) must be closed.

- **Delimit retrieved chunks as data,** with IDs and sources, separate from instructions; it reduces injection without preventing it.
- **No exfiltration channels in the answer.** Rendered links and images only to allowed domains, and no tools with outbound side effects in a retrieval-only feature ([Design Rules](/docs/security/ai-security#design-rules)).
- **Provenance and write controls on the index.** Who wrote each source, how trusted it is, and which sources may be ingested at all, so a planted document can't become trusted context for every user ([Memory and Retrieval Poisoning](/docs/security/ai-security#memory-and-retrieval-poisoning)).
- **Injection cases in the eval set:** documents that try to redirect the answer, leak other chunks or change the citation format.

## Cost

Retrieval moves cost from every call (a huge prompt) to ingestion (embedding the corpus) and storage. Account each part per tenant, beside the generation costs in [LLM Features](/docs/building-blocks/llm-features#cost) ([Cost & FinOps](/docs/operations/cost-and-finops#measure-cost-per-unit-not-just-in-total)).

- **Embedding at ingestion.** Providers price embeddings per input token (OpenAI: "Usage is priced per input token"). The content hash skips unchanged chunks, keeping routine re-ingestion near free.
- **Re-embedding is the big bill.** A model change re-embeds the whole corpus. Use batch APIs where offered, and budget it in the migration.
- **Contextualization is a one-time generation cost** per chunk, cheap with caching at Anthropic's figure, but repeated on every re-chunk.
- **Storage and memory.** Dimensions times rows times bytes per dimension, plus the index. Smaller dimensions, `halfvec` and binary quantization each cut it; the eval says what quality each costs.
- **Reranking is per query.** Price per search times question volume; the candidate count is the lever.
- **Generation shrinks.** Twenty good chunks instead of a whole manual means fewer input tokens on every call. That saving usually pays for the rest; check that it does.

## Checklist

- **Long context for small, shared, stable corpora;** retrieval for large, permissioned or changing data; fine-tuning for behavior, never facts.
- **Postgres with pgvector and full-text** in the existing database, until a measured load or missing feature says otherwise.
- **Chunks follow document structure,** carry title path and offsets, fit every candidate model's input limit, and skip re-embedding when unchanged.
- **Embedding model chosen on your labelled set,** query and document input types set in the adapter, vectors normalized for the operator.
- **Model and dimensions stored on every vector;** queries embedded with the active model; migrations re-embed, build a new partial index, compare, then switch.
- **HNSW by default,** `ef_search` raised per query, iterative scans on (default from pgvector 1.0), large tenants partitioned, index recall measured against exact search.
- **Hybrid retrieval fused by rank,** reranked within a deadline, strongest chunks first.
- **Recall@k on a labelled set** for every pipeline change, separate from answer evals.
- **Tenant and permission filters inside both queries,** candidates rechecked against current permissions before the prompt, agents retrieving as the user.
- **Vectors classified like their source text;** deletes cascade, erasure reaches every derived copy, retention follows the source.
- **Retrieved text treated as untrusted,** with provenance, ingestion controls, no exfiltration channels and injection cases in the evals.
- **Ingestion, re-embedding, storage, reranking and generation costs** accounted per tenant.

## References

**Reference**

- [pgvector](https://github.com/pgvector/pgvector), distance operators, exact vs approximate search, HNSW and IVFFlat parameters and defaults, dimension limits and storage sizes, filtering, partitioning for tenants, mixed-dimension columns with partial indexes, quantization, hybrid search and vacuuming
- [pgvector: Changelog](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md), iterative scans added in 0.8.0 and enabled by default for HNSW in 1.0.0 (2026-12-08)
- [pgvector 0.8.7 README: Iterative index scans](https://github.com/pgvector/pgvector/tree/v0.8.7#iterative-index-scans), strict and relaxed ordering, `hnsw.max_scan_tuples` and enabling scans before 1.0
- [OpenAI: Vector embeddings](https://developers.openai.com/api/docs/guides/embeddings), default dimensions, the `dimensions` parameter, input limits, normalization and per-token pricing
- [OpenAI: Model optimization](https://developers.openai.com/api/docs/guides/model-optimization), what fine-tuning and in-prompt context are each for
- [Google: Embeddings](https://aistudio.google.com/docs/embeddings), task types, output dimensionality, normalization, input limits and incompatible embedding spaces between model versions
- [Voyage AI: Text embeddings](https://docs.voyageai.com/docs/embeddings), context lengths, output dimensions and query and document input types
- [Cohere: Embeddings](https://docs.cohere.com/docs/embeddings), required `input_type` values and compressed embedding types
- [Cohere: Rerank API](https://docs.cohere.com/reference/rerank), per-document truncation and the recommended document count per request
- [PostgreSQL: Controlling Text Search](https://www.postgresql.org/docs/current/textsearch-controls.html), `websearch_to_tsquery`, and how `ts_rank` and `ts_rank_cd` rank
- [Elasticsearch: Reciprocal rank fusion](https://www.elastic.co/docs/reference/elasticsearch/rest-apis/reciprocal-rank-fusion), the RRF formula, no tuning and the default rank constant of 60
- [OWASP: LLM08:2025 Vector and Embedding Weaknesses](https://genai.owasp.org/llmrisk/llm082025-vector-and-embedding-weaknesses/), cross-context leaks, embedding inversion, poisoning and permission-aware stores

**In practice**

- [Anthropic: Introducing Contextual Retrieval](https://www.anthropic.com/engineering/contextual-retrieval), the 200,000-token threshold, contextual chunks and their cost, hybrid retrieval, reranking and recall@20 results
- [MTEB leaderboard](https://huggingface.co/spaces/mteb/leaderboard), current embedding model results by task and language
- [Lewis et al.: Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401), the 2020 paper pairing parametric memory with a dense vector index, and provenance and updating knowledge as open problems
- [Malkov and Yashunin: Efficient and robust approximate nearest neighbor search using Hierarchical Navigable Small World graphs](https://arxiv.org/abs/1603.09320), the HNSW algorithm as a hierarchy of proximity graphs
- [Muennighoff et al.: MTEB: Massive Text Embedding Benchmark](https://arxiv.org/abs/2210.07316), 8 tasks, 58 datasets and 112 languages, and no single method dominating
- [Morris et al.: Text Embeddings Reveal (Almost) As Much As Text](https://arxiv.org/abs/2310.06816), embedding inversion recovering 92% of 32-token inputs exactly and full names from clinical notes
