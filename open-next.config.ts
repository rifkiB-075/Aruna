import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Aplikasi tidak memakai ISR/revalidasi, jadi cache hanya menyajikan hasil
// prerender saat build dari Workers Static Assets (tanpa binding tambahan).
export default defineCloudflareConfig({
  incrementalCache: staticAssetsIncrementalCache,
  enableCacheInterception: true,
});
