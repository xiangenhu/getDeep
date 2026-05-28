import { Storage } from '@google-cloud/storage';
import crypto from 'crypto';

const storage = new Storage({
  projectId: process.env.GCS_PROJECT_ID,
  keyFilename: process.env.GCS_KEY_FILE,
});

const bucketName = process.env.GCS_BUCKET_NAME!;

export async function uploadImage(
  buffer: Buffer,
  originalName: string,
  contentType: string
): Promise<{ gcsPath: string; publicUrl: string }> {
  const ext = originalName.split('.').pop() || 'jpg';
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const gcsPath = `uploads/${fileName}`;

  const bucket = storage.bucket(bucketName);
  const file = bucket.file(gcsPath);

  await file.save(buffer, {
    contentType,
    metadata: {
      originalName,
    },
  });

  const [signedUrl] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + 60 * 60 * 1000,
  });

  return { gcsPath, publicUrl: signedUrl };
}

export async function getSignedUrl(gcsPath: string, expiresInMinutes = 60): Promise<string> {
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(gcsPath);
  const [signedUrl] = await file.getSignedUrl({
    action: 'read',
    expires: Date.now() + expiresInMinutes * 60 * 1000,
  });
  return signedUrl;
}

export async function downloadAsBuffer(gcsPath: string): Promise<Buffer> {
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(gcsPath);
  const [contents] = await file.download();
  return contents;
}

export async function saveJSON(path: string, data: unknown): Promise<void> {
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(path);
  await file.save(JSON.stringify(data), {
    contentType: 'application/json',
  });
}

export async function loadJSON<T>(path: string): Promise<T | null> {
  const bucket = storage.bucket(bucketName);
  const file = bucket.file(path);
  const [exists] = await file.exists();
  if (!exists) return null;
  const [contents] = await file.download();
  return JSON.parse(contents.toString()) as T;
}

export async function fileExists(path: string): Promise<boolean> {
  const bucket = storage.bucket(bucketName);
  const [exists] = await bucket.file(path).exists();
  return exists;
}

export async function saveBuffer(path: string, buffer: Buffer, contentType: string): Promise<void> {
  const bucket = storage.bucket(bucketName);
  await bucket.file(path).save(buffer, { contentType });
}

// All object names under a prefix (e.g. "movies/abc/").
export async function listFiles(prefix: string): Promise<string[]> {
  const bucket = storage.bucket(bucketName);
  const [files] = await bucket.getFiles({ prefix });
  return files.map((f) => f.name);
}

// Immediate "subfolder" names under a prefix — used to enumerate movie variants.
// For prefix "movies/abc/" returns ["v1", "v2", ...] (the last path segment).
export async function listSubfolders(prefix: string): Promise<string[]> {
  const normalized = prefix.endsWith('/') ? prefix : `${prefix}/`;
  const bucket = storage.bucket(bucketName);
  const [, , apiResponse] = await bucket.getFiles({ prefix: normalized, delimiter: '/', autoPaginate: false });
  const prefixes: string[] = (apiResponse as { prefixes?: string[] })?.prefixes ?? [];
  return prefixes.map((p) => p.slice(normalized.length).replace(/\/$/, '')).filter(Boolean);
}
