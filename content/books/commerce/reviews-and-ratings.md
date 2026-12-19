+++
title = "Reviews & Ratings"
description = "Product reviews in commerce: requests from order lines, Amazon Vine sampling, seller moderation, Google store and product ratings, and syndication."
category = "Commerce Industry"
order = 2333
part = "Marketplaces"
tags = ["commerce", "reviews", "ratings", "ftc", "syndication", "ugc"]
+++

A product's star rating is the most persuasive number on its page, and the one the seller is most tempted to manage. A brand can ask every buyer for a review, or only the happy ones. It can give free product to reviewers, or a discount for five stars. It can show every review, or hide the one-star reviews. It can syndicate its reviews to forty retailers' sites, or buy reviews from a broker. The first of each pair is lawful practice; the second is, as of October 2026, a violation of a federal trade regulation rule with civil penalties, of EU and UK banned-practice lists, and of every marketplace's and Google's policies. What separates them is rarely the technology. It's whether sentiment decided who was asked, who was rewarded and what was shown, and whether the records can prove it didn't. Health care adds one more limit, on what a practice may say back ([Replying Without Disclosing](/books/health-tech/reviews-and-reputation#replying-without-disclosing)).

This chapter covers what is particular to product reviews: requests tied to order lines, sampling through Amazon Vine, who moderates on a store that also has sellers, Google's store and product ratings, and syndication across retailers. The general practice (who to ask, gating, incentives, scoring, moderation, fakes, replies) and the law behind it, including the FTC's Consumer Reviews and Testimonials Rule and the EU and UK rules, are the playbook's [Reviews & Ratings](/docs/building-blocks/reviews-and-ratings). Reviews on peer-to-peer marketplaces, where both sides review each other, are the User-Generated Platforms volume's [Messaging, Reviews & Reputation](/books/user-generated-platforms/messaging-and-reviews#reviews), which covers simultaneous reveal, retaliation and seller feedback. Influencer endorsements and affiliate disclosures are [Affiliates and Influencers](/books/commerce/acquisition-and-attribution#affiliates-and-influencers). The chapter extends `products` and `order_lines` from [The Core Data Model](/books/commerce/commerce-business#the-core-data-model) and adds `review_requests`, `reviews`, `review_media` and `review_moderation_actions`.

## How the Platforms Do It

As of October 2026, from vendor and platform documentation:

| Platform | What it is | How reviews are collected | Integrity rules it publishes | Syndication |
| --- | --- | --- | --- | --- |
| **Amazon** | The marketplace's own reviews on each product page | The Request a Review button and Customer Reviews tool send Amazon's own request; Amazon Vine gives free units to invited reviewers | Sellers may not "attempt to influence customer ratings, feedback, and reviews," ask buyers to remove negative reviews or post positive ones, and may only report reviews, not edit them | None outward; Amazon reviews stay on Amazon |
| **Bazaarvoice** | A ratings and reviews network of "12,000+ brand and retail websites" | Post-purchase requests, sampling, imported content | "Consumer sentiment about a product should not dictate who is requested or allowed to submit a review"; clients can't moderate their own content; incentivized and employee reviews are badged | Brand reviews syndicated to retailers in its network; imported content without authenticity data "will not be eligible for syndication"; a syndication partnership with Google |
| **PowerReviews** | Ratings and reviews, sampling and UGC syndication for brands and retailers | Post-purchase requests and sampling | Published by the vendor | To retailer partners |
| **Google Customer Reviews** | Google's own post-purchase survey for merchants, feeding store ratings | A survey opt-in after checkout, which Google "requires that you display ... to all your users" | The all-users rule rules out choosing whom to ask | Into Google store ratings |
| **Shopify** | Reviews through third-party apps (Yotpo, Okendo, Judge.me and others) | Each app's request flows | Each app's | Several feed Google product ratings |

Shopify's own Product Reviews app shows as "not currently available on the Shopify App Store," which leaves reviews on Shopify to the app ecosystem.

Three patterns run through the table:

- **Collection is post-purchase and automated.** Every system sends a request after delivery to every buyer; the integrity question is whether "every" is true.
- **Moderation is the platform's, not the seller's.** Amazon reports-only, Bazaarvoice's no self-moderation and Google's all-users rule all take the decision to hide a review away from the party that benefits from hiding it.
- **Reviews travel.** A brand's reviews are syndicated to retailers and to Google, with authenticity data attached; content that can't show where it came from doesn't travel.

## Collecting Reviews

The rule is the same as anywhere: [ask everyone, the same way](/docs/building-blocks/reviews-and-ratings#ask-everyone-the-same-way), with no review gating (sending only the happy buyers to the review form). For products, the request hangs off the order line:

- **Requests go to every eligible line.** Eligibility is delivered, past a waiting period set per category, one request per order line. A return, a refund or a support ticket isn't a reason to skip it; an open case only delays it.
- **Verified purchase is a fact, not a badge.** A review tied to an order line is from a buyer; the badge is computed from that link. Reviews not tied to a purchase (on a product page open to anyone) are labeled as such.
- **One review per buyer per product,** editable by its author, never by the seller.
- **Reviews of the item that was sold.** Reviews attach to the variant the buyer bought and roll up to the product. Color and size share a score; a different or newer product never inherits one ([Merged Products and Syndicated Reviews](/docs/building-blocks/reviews-and-ratings#merged-products-and-syndicated-reviews)).

## Incentives and Sampling

A reward for reviewing is lawful and a reward for a particular rating isn't ([Incentives](/docs/building-blocks/reviews-and-ratings#incentives)). The industry's general shape is Bazaarvoice's: incentivized reviews are allowed when every recipient is asked and the reward doesn't depend on the rating, and they carry a badge saying so.

**Amazon Vine** is the marketplace's sanctioned sampling program. As of October 2026, from Amazon's program page, enrollment requires a Professional selling account and a Brand Registry role (or generic products), and FBA products with "fewer than 30 reviews," excluding adult, digital and bundled products. A seller enrolls up to 30 units per parent product. Reviewers, called Vine Voices, are "selected based on the insightfulness of the reviews that they've published." The fee per parent product is $0 for 1 to 2 units, $75 for 3 to 10 and $200 for 11 to 30, charged after the first review, and not at all if no review arrives within 90 days. Amazon chooses the reviewers and labels their reviews; the seller controls nothing about who reviews or what they write. That is what keeps sampling lawful: the brand provides product, the program provides independence.

## Moderation and Suppression

What may be withheld, and how to show that sentiment didn't decide it, is in [Moderate by Policy, Not by Sentiment](/docs/building-blocks/reviews-and-ratings#moderate-by-policy-not-by-sentiment). A store adds two questions:

- **Who decides.** On a store with third-party sellers, or a brand's reviews shown by a retailer, the party being reviewed has the most to gain from hiding a review. Give sellers a report button, as Amazon does, and one public reply, and keep the decision with the store.
- **What the terms of sale say.** A clause restricting buyers' reviews, penalizing them or claiming the rights in them is void under the Consumer Review Fairness Act, and offering it is unlawful ([The Law](/docs/building-blocks/reviews-and-ratings#the-law)).

## Fake Reviews and the FTC Rule

The rule's prohibitions, penalties and recent cases are in [The FTC Rule, Section by Section](/docs/building-blocks/reviews-and-ratings#the-ftc-rule-section-by-section). Two things are particular to commerce:

- **A review before delivery is a review of something else.** The FTC's 2024 order against Sitejabber (GGL Projects) alleged it presented ratings as reflecting buyers' experiences when many came from people who "had not yet received" what they bought; it was made final January 3, 2025. Ask after delivery, and label anything collected at checkout as a rating of the checkout.
- **Marketplaces enforce their own rules at scale.** Amazon's 2025 Trustworthy Shopping Experience Report says it "proactively blocked hundreds of millions of suspected fake reviews" and that legal action led "over 40 fake review brokers and related websites" to cease activity in 2025.

## EU and UK Rules

The EU and UK rules are summarized in [The Law](/docs/building-blocks/reviews-and-ratings#the-law). For a store, both come down to saying how it knows its reviews are real, and acting on fakes. In the EU, a "verified purchase" badge without the purchase link behind it is a banned practice, and the disclosure of how reviews are checked belongs on the page that shows them.

## Google Seller and Product Ratings

Reviews leave the store through Google:

- **Store ratings** (formerly seller ratings) show a store's rating in Google Shopping and ads. As of October 2026 a store generally needs "at least 100 eligible, unique reviews," and to show with ads "at least 3.5 out of 5 stars"; sources are Google Customer Reviews, third-party review partners (Trustpilot, Yotpo and others), Google Search users and Google's shopping research, calculated per country.
- **Product ratings** come from a product reviews data source submitted to Merchant Center or through an approved aggregator; aggregators set their own minimums (several require 50 reviews), and matching to the catalog uses product identifiers such as GTINs.
- **Review snippets** in organic results come from `Review` and `AggregateRating` structured data on a `Product` page ([Structured Data](/books/commerce/storefronts#structured-data)); `AggregateRating` needs `ratingValue` and "at least one of ratingCount or reviewCount." A store's reviews of itself aren't eligible for stars; its product pages are ([Stars in Search Results](/docs/building-blocks/reviews-and-ratings#stars-in-search-results)).

## Syndication

Syndication sends a brand's reviews to the retailers that sell its products, so a new retailer listing launches with the brand's reviews already on it. Bazaarvoice's network and PowerReviews' partners are the main US routes, and Google's product ratings are syndication of a kind. The rules that make it honest:

- **Provenance travels with the review.** Each syndicated review carries its origin ("Originally posted on brand.com"), whether it was incentivized or from a sampling program, and its verified-purchase status at the source. Bazaarvoice won't syndicate imported content without authenticity data.
- **Matching is by product identifier.** Reviews attach to the retailer's listing through GTIN or the brand's product ID; a mismatched identifier puts reviews on the wrong product, which is a misrepresentation on someone else's site.
- **Removal propagates.** A review removed at the source (by its author or for policy) is removed everywhere it was syndicated; the syndication log is what makes that possible.
- **The EU disclosure applies to each display.** A retailer showing syndicated reviews must say how it ensures they come from buyers, which it can only do if the source's checks travel with them.

## How to Build It

Requests, reviews tied to order lines, media, and every moderation decision, extending `products` and `order_lines` from [The Core Data Model](/books/commerce/commerce-business#the-core-data-model). These are one-sided product reviews; the User-Generated Platforms volume's `reviews` table is the two-sided marketplace version, with a review per side per booking sealed until reveal ([How to Build It](/books/user-generated-platforms/messaging-and-reviews#how-to-build-it)):

```sql
CREATE TABLE review_requests (             -- every ask, so "we asked everyone" is provable
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  order_line_id   UUID NOT NULL REFERENCES order_lines (id),
  customer_id     UUID NOT NULL REFERENCES customers (id),
  rule_version    TEXT NOT NULL,           -- the eligibility rule that selected this line
  channel         TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'in_app', 'package_insert',
                    'marketplace')),
  incentive       TEXT,                    -- null, or the offer as shown; never rating-dependent
  sent_at         TIMESTAMPTZ NOT NULL,
  UNIQUE (order_line_id, sent_at)
);

CREATE TABLE reviews (                     -- one buyer's review of one product
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  product_id      UUID NOT NULL REFERENCES products (id),
  item_id         UUID REFERENCES items (id),          -- the variant bought, when known
  order_line_id   UUID REFERENCES order_lines (id),    -- null: not tied to a purchase
  customer_id     UUID REFERENCES customers (id),
  source          TEXT NOT NULL CHECK (source IN ('native', 'syndicated', 'imported',
                    'sampling', 'marketplace')),
  source_ref      TEXT,                    -- the origin site and its review ID
  material_connection TEXT CHECK (material_connection IN ('incentivized', 'free_product',
                    'employee', 'other')),  -- disclosed with the review when set
  rating          SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
  title           TEXT,
  body            TEXT,
  locale          TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('pending', 'published', 'withheld',
                    'removed_by_author')),
  submitted_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published_at    TIMESTAMPTZ,
  UNIQUE (product_id, customer_id)
);

CREATE TABLE review_media (
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  review_id       UUID NOT NULL REFERENCES reviews (id),
  kind            TEXT NOT NULL CHECK (kind IN ('image', 'video')),
  object_key      TEXT NOT NULL,
  status          TEXT NOT NULL CHECK (status IN ('pending', 'published', 'withheld'))
);

CREATE TABLE review_moderation_actions (   -- every decision, with the clause that justified it
  id              UUID PRIMARY KEY DEFAULT uuidv7(),
  review_id       UUID NOT NULL REFERENCES reviews (id),
  action          TEXT NOT NULL CHECK (action IN ('publish', 'withhold', 'reinstate',
                    'flag_suspected_fake', 'respond')),
  reason          TEXT CHECK (reason IN ('trade_secret', 'defamatory', 'harassing', 'obscene',
                    'discriminatory', 'personal_information', 'clearly_false',
                    'suspected_fake', 'unrelated', 'spam', 'legal_order')),
  policy_version  TEXT NOT NULL,
  decided_by      TEXT NOT NULL,           -- a moderator, or a model and its version
  evidence        JSONB,                   -- signals behind a suspected-fake call
  decided_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (action NOT IN ('withhold', 'flag_suspected_fake') OR reason IS NOT NULL)
);

ALTER TABLE products
  ADD COLUMN rating_average NUMERIC(3, 2),  -- derived from published reviews, refreshed
  ADD COLUMN rating_count   INT NOT NULL DEFAULT 0;

-- Gating check: share of delivered lines in a period that got a request, by rule version.
SELECT r.rule_version, COUNT(DISTINCT r.order_line_id)::NUMERIC / NULLIF(d.lines, 0) AS asked
FROM review_requests r,
     (SELECT COUNT(*) AS lines FROM order_lines ol JOIN fulfillment_lines fl
        ON fl.order_line_id = ol.id JOIN fulfillments f ON f.id = fl.fulfillment_id
      WHERE f.status = 'delivered' AND f.created_at <@ $1::tstzrange) d
WHERE r.sent_at <@ $1
GROUP BY r.rule_version, d.lines;
```

Design notes:

- **The reason list is the rule's list.** `review_moderation_actions.reason` is the FTC rule's sentiment-neutral grounds (and spam and legal orders); there is no reason for "negative." A withheld review without a reason can't be written ([Notices and Statements of Reasons](/docs/building-blocks/trust-and-safety#notices-and-statements-of-reasons)).
- **Verified purchase is a join.** The badge is `order_line_id IS NOT NULL` with the line delivered. A later refund doesn't remove it, because the buyer still had the product and dropping them would tilt the score. It's never set by hand, and imported reviews keep their source's status in `source_ref` rather than gaining a local one.
- **Ratings are derived.** `rating_average` and `rating_count` are computed from published reviews on a schedule or on change, never edited, and the same numbers go to the page, the structured data and the feed to Google.
- **Requests are logged even when nobody answers.** `review_requests` is what proves every buyer was asked; the gating query above should show the same coverage for every eligibility path, and a drop for one segment is a finding.
- **Detection proposes, policy decides.** Fake-review signals (linked accounts, bursts, text similarity, reviewers who never bought) feed a score that queues a review; the action records the model version and evidence ([Risk Scoring](/docs/building-blocks/risk-scoring), [The Decision Record](/docs/building-blocks/risk-scoring#the-decision-record)).
- **Syndication is an outbox.** Publication and removal events go to each syndication partner and are logged per partner, so a removal reaches every copy ([The Transactional Outbox](/docs/architecture/events#the-transactional-outbox)).

## Auditing

- **Every review request,** with the eligibility rule version and any incentive offered, so a gating or incentive question has an answer.
- **Every review as submitted,** its purchase link and material connection, and every edit by its author.
- **Every moderation action** with its reason, policy version, decider and evidence; the FTC's suppression rule, the EU's verification duty and the CMA's guidance all look here.
- **Syndication in and out,** with provenance and removals per partner.
- **The store's published review policy, versioned,** which is the EU's Article 7(6) disclosure and the CMA's expected policy.

## What This Means for the System You Build

- **Ask every buyer the same way,** with no sentiment check before the request, and log every request.
- **Tie reviews to order lines,** and compute verified purchase from the link.
- **Reward reviewing, never ratings,** and disclose every material connection on the review.
- **Withhold only for sentiment-neutral reasons,** recorded per review; never hide low ratings or let sellers moderate their own reviews.
- **Say how you check reviews,** because EU law makes it material and UK law requires reasonable steps.
- **Derive ratings,** and send the same numbers to the page, structured data and Google.
- **Syndicate with provenance,** match by product identifier, and propagate removals.
- **Strike gag clauses** from terms of sale; under the Consumer Review Fairness Act they're void and offering them is unlawful.

## References

**Platform documentation**

- [Amazon: Customer Reviews tool](https://sell.amazon.com/tools/customer-reviews), Request a Review and what sellers may not do
- [Amazon: Vine](https://sell.amazon.com/programs/vine), eligibility, units, fees and how Vine Voices are chosen
- [Amazon: 2025 Trustworthy Shopping Experience Report](https://trustworthyshopping.aboutamazon.com/2025-trustworthy-shopping-experience-report), fake reviews blocked and brokers stopped
- [Bazaarvoice: Company](https://www.bazaarvoice.com/company), network size ("12,000+ brand and retail websites")
- [Bazaarvoice: Partners with Google to bring reviews to Gemini](https://www.bazaarvoice.com/blog/bazaarvoice-google-partnership-ai-shopping), Google syndication into the Shopping Graph (May 7, 2026)
- [Bazaarvoice: Authenticity Policy](https://www.bazaarvoice.com/legal/authenticity-policy/), sentiment-neutral requests, no self-moderation, badges and syndication eligibility
- [PowerReviews](https://www.powerreviews.com/), ratings, sampling and syndication
- [Shopify App Store: Product Reviews](https://apps.shopify.com/product-reviews), the app's availability
- [Google: Store ratings overview](https://support.google.com/merchants/answer/190657), review minimums, the 3.5-star threshold and sources
- [Google: Google Customer Reviews opt-in](https://support.google.com/merchants/answer/7188525), showing the survey opt-in to all users
- [Google: How to submit product reviews data](https://support.google.com/merchants/answer/7045996), product reviews sources and aggregators
- [Google Search Central: Review snippet structured data](https://developers.google.com/search/docs/appearance/structured-data/review-snippet), required properties and self-serving reviews

**Regulators and rules**

- [FTC: Sitejabber](https://www.ftc.gov/legal-library/browse/cases-proceedings/sitejabber), ratings from people who hadn't received the product

**EU**

- [Directive (EU) 2019/2161, Article 3](https://www.legislation.gov.uk/eudr/2019/2161/article/3), UCPD Article 7(6) and Annex I points 23b and 23c
