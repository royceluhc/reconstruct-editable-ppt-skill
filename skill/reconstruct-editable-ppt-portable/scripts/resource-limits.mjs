import fs from 'node:fs/promises';

export const DEFAULT_LIMITS = Object.freeze({
  inputBytes: 100 * 1024 * 1024,
  imageCount: 200,
  imagePixels: 40 * 1024 * 1024,
  assetCount: 1000,
  zipEntries: 5000,
  zipEntryBytes: 50 * 1024 * 1024,
  zipUncompressedBytes: 250 * 1024 * 1024,
  zipCompressionRatio: 200,
});

export function positiveInteger(value, name, fallback) {
  const parsed = value === undefined ? fallback : Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) throw new Error(`${name} must be a positive integer.`);
  return parsed;
}

export async function readRegularFile(file, maxBytes, label = 'Input') {
  const stat = await fs.lstat(file);
  if (stat.isSymbolicLink() || !stat.isFile()) throw new Error(`${label} must be a regular file.`);
  if (stat.size > maxBytes) throw new Error(`${label} exceeds the ${maxBytes}-byte input limit.`);
  return fs.readFile(file);
}

export async function assertRegularFileWithinLimit(file, maxBytes, label = 'Input') {
  const stat = await fs.lstat(file);
  if (stat.isSymbolicLink() || !stat.isFile()) throw new Error(`${label} must be a regular file.`);
  if (stat.size > maxBytes) throw new Error(`${label} exceeds the ${maxBytes}-byte input limit.`);
  return stat;
}

export function validateZipLimits(zip, limits) {
  const entries = Object.values(zip.files);
  if (entries.length > limits.maxEntries) {
    throw new Error(`PPTX contains ${entries.length} ZIP entries; limit is ${limits.maxEntries}.`);
  }
  let totalUncompressed = 0;
  for (const entry of entries) {
    if (entry.dir) continue;
    const uncompressed = Number(entry?._data?.uncompressedSize ?? 0);
    const compressed = Number(entry?._data?.compressedSize ?? 0);
    if (!Number.isFinite(uncompressed) || uncompressed < 0) throw new Error(`Invalid ZIP entry size for ${entry.name}.`);
    if (uncompressed > limits.maxEntryBytes) {
      throw new Error(`ZIP entry ${entry.name} exceeds the ${limits.maxEntryBytes}-byte limit.`);
    }
    if (compressed > 0 && uncompressed / compressed > limits.maxCompressionRatio) {
      throw new Error(`ZIP entry ${entry.name} exceeds the compression-ratio limit.`);
    }
    totalUncompressed += uncompressed;
    if (totalUncompressed > limits.maxUncompressedBytes) {
      throw new Error(`PPTX uncompressed content exceeds the ${limits.maxUncompressedBytes}-byte limit.`);
    }
  }
}

export function assertImageDimensions(metadata, maxPixels, label = 'Image') {
  const width = Number(metadata.width);
  const height = Number(metadata.height);
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width <= 0 || height <= 0) {
    throw new Error(`Unable to read valid dimensions for ${label}.`);
  }
  if (width * height > maxPixels) throw new Error(`${label} exceeds the ${maxPixels}-pixel limit.`);
  return { width, height };
}
