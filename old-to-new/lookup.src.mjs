import * as http from "./node_modules/@actions/cache/lib/internal/cacheHttpClient.js";
import * as cacheUtils from "./node_modules/@actions/cache/lib/internal/cacheUtils.js";

// Prints what the cache service holds for a key under each cache version, and
// fails unless that matches the expectation. It prints no URL.
// Usage: lookup <key> <path> <old: none|single> <new: none|single|chunked>
const [key, path, wantOld, wantNew] = process.argv.slice(2);
const compressionMethod = await cacheUtils.getCompressionMethod();

async function describe(chunkedMode) {
    process.env["WARPBUILD_CACHE_CHUNKED"] = String(chunkedMode);
    const entry = await http.getCacheEntry(key, [], [path], {
        compressionMethod,
        enableCrossOsArchive: false,
        enableCrossArchArchive: false
    });
    // In chunked mode a hit marked olderVersion is the old entry again.
    if (!entry || (chunkedMode && entry.olderVersion)) return "none";
    const chunks = entry.s3?.chunks?.length ?? 0;
    console.log(
        `  provider ${entry.provider}, chunks ${chunks}, version ${entry.cache_entry?.cache_version?.slice(0, 12)}`
    );
    return chunks > 0 ? "chunked" : "single";
}

console.log("old version:");
const old = await describe(false);
console.log(`  ${old} (expected ${wantOld})`);
console.log("new version:");
const now = await describe(true);
console.log(`  ${now} (expected ${wantNew})`);
process.exit(old === wantOld && now === wantNew ? 0 : 1);
