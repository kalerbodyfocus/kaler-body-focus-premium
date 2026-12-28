import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createClient } from "@sanity/client";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function loadEnvFile(envPath) {
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    let val = trimmed.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function makeReviewDedupeKey(r) {
  const cleanAuthor = (r.author || "").trim().toLowerCase().replace(/\s+/g, " ");
  const cleanText = (r.text || "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 120);
  return `${cleanAuthor}::${cleanText}`;
}

function makeSanityReviewDocId(r) {
  const key = makeReviewDedupeKey(r);
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `greview-${(hash >>> 0).toString(36)}`;
}

async function fetchLivePlacesReviews(apiKey, placeId) {
  if (!apiKey || !placeId) return { reviews: [], averageRating: null, totalCount: null };
  const url = `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`;
  const res = await fetch(url, {
    headers: {
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "reviews,rating,userRatingCount",
    },
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Google Places API failed (${res.status}): ${body}`);
  }
  const data = await res.json();
  console.log(
    `Google Places API: rating=${data.rating ?? "?"}, totalCount=${data.userRatingCount ?? "?"}, returned=${Array.isArray(data.reviews) ? data.reviews.length : 0}`,
  );
  const reviews = Array.isArray(data.reviews)
    ? data.reviews
        .map((r) => ({
          author: r.authorAttribution?.displayName || "Google Reviewer",
          avatarUrl: r.authorAttribution?.photoUri || "",
          rating: r.rating || 5,
          timeDescription: r.relativePublishTimeDescription || "Verified on Google",
          text: r.text?.text || "",
        }))
        .filter((r) => r.text.trim().length > 0)
    : [];
  return {
    reviews,
    averageRating: typeof data.rating === "number" ? data.rating : null,
    totalCount: typeof data.userRatingCount === "number" ? data.userRatingCount : null,
  };
}

async function main() {
  loadEnvFile(path.join(rootDir, ".env"));

  const projectId = (process.env.VITE_SANITY_PROJECT_ID || process.env.SANITY_PROJECT_ID || "").trim();
  const dataset = (process.env.VITE_SANITY_DATASET || process.env.SANITY_DATASET || "production").trim();
  const token = (process.env.SANITY_API_TOKEN || "").trim();

  if (!projectId || !token) {
    console.error("Missing VITE_SANITY_PROJECT_ID or SANITY_API_TOKEN in .env");
    process.exit(1);
  }

  const client = createClient({
    projectId,
    dataset,
    apiVersion: "2024-03-11",
    token,
    useCdn: false,
  });

  const { reviews: liveReviews, averageRating, totalCount } = await fetchLivePlacesReviews(
    (process.env.GOOGLE_PLACES_API_KEY || "").trim(),
    (process.env.GOOGLE_PLACE_ID || "").trim(),
  );

  const seedPath = path.join(__dirname, "google-reviews-seed.json");
  const seedRaw = fs.existsSync(seedPath) ? JSON.parse(fs.readFileSync(seedPath, "utf8")) : [];
  const seedReviews = Array.isArray(seedRaw) ? seedRaw : [];

  const allReviews = [...liveReviews, ...seedReviews].filter(
    (r) => r?.author?.trim() && r?.text?.trim(),
  );

  const seen = new Set();
  let imported = 0;

  for (const review of allReviews) {
    const key = makeReviewDedupeKey(review);
    if (seen.has(key)) continue;
    seen.add(key);

    const docId = makeSanityReviewDocId(review);
    const avatarUrl = review.avatarUrl || review.avatar || "";
    const doc = {
      _id: docId,
      _type: "googleReview",
      author: review.author.trim(),
      avatarUrl,
      rating: Number(review.rating) || 5,
      timeDescription: review.timeDescription || "Verified on Google",
      text: review.text.trim(),
      ...(typeof review.order === "number" ? { order: review.order } : {}),
    };

    await client.createIfNotExists(doc);
    await client
      .patch(docId)
      .set({
        rating: doc.rating,
        text: doc.text,
        timeDescription: doc.timeDescription,
        ...(avatarUrl ? { avatarUrl } : {}),
        ...(typeof doc.order === "number" ? { order: doc.order } : {}),
      })
      .commit();
    imported++;
  }

  if (typeof averageRating === "number" || typeof totalCount === "number") {
    await client.createOrReplace({
      _id: "googleReviewsMeta",
      _type: "googleReviewMeta",
      averageRating,
      totalCount,
      lastSyncedAt: new Date().toISOString(),
    });
  }

  const totalInSanity = await client.fetch(`count(*[_type == "googleReview"])`);
  console.log(`Processed ${imported} unique reviews. Total archived in Sanity now: ${totalInSanity}`);
}

main().catch((err) => {
  console.error("Import failed:", err);
  process.exit(1);
});
