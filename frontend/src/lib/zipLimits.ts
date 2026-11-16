import type JSZip from "jszip";

/**
 * Sum the uncompressed size of a loaded zip. Fail closed when JSZip does not
 * expose a size, otherwise the zip-bomb cap would silently do nothing.
 */
export function zipUncompressedBytes(archive: JSZip): number {
  let total = 0;
  for (const path in archive.files) {
    const entry = archive.files[path];
    if (entry.dir) continue;
    const size = (entry as unknown as { _data?: { uncompressedSize?: number } })._data?.uncompressedSize;
    if (typeof size !== "number" || !Number.isFinite(size)) {
      throw new Error("This bundle's size cannot be checked, so it was not loaded.");
    }
    total += size;
  }
  return total;
}
