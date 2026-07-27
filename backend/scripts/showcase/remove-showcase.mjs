import { includedAssetPaths, stores } from './showcase-data.mjs';
if (process.argv.includes('--execute')) throw new Error('Removal is approval-gated; this Sprint only permits dry run.');
console.info(`Removal dry run: would target ${stores.length} stores, ${stores.length} branches, ${stores.flatMap((s) => s.offers).length} offers, and ${includedAssetPaths.length} approved media files in the reserved 9729 range. No database or file mutation occurred.`);
