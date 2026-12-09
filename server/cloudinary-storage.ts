import crypto from 'node:crypto';

type CloudinaryConfig = {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
};

type CloudinaryUploadResponse = {
  secure_url?: string;
  url?: string;
};

const ENCRYPTED_JSON_PREFIX = 'pt-json-v1';

function getJsonEncryptionSecrets() {
  const secrets = [process.env.DATA_ENCRYPTION_KEY, process.env.JWT_SECRET]
    .map((value) => String(value || '').trim())
    .filter(Boolean);

  if (secrets.length) {
    return Array.from(new Set(secrets));
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('DATA_ENCRYPTION_KEY or JWT_SECRET is required for private JSON storage.');
  }

  return ['peaceful-taste-development-only-encryption-key'];
}

function deriveJsonEncryptionKey(secret: string) {
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptJsonPayload(data: unknown) {
  const [secret] = getJsonEncryptionSecrets();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveJsonEncryptionKey(secret), iv);
  const plaintext = Buffer.from(JSON.stringify(data, null, 2), 'utf8');
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return Buffer.from(
    [
      ENCRYPTED_JSON_PREFIX,
      iv.toString('base64url'),
      authTag.toString('base64url'),
      ciphertext.toString('base64url'),
    ].join('.'),
    'utf8'
  );
}

function decryptJsonPayload<T>(buffer: Buffer) {
  const text = buffer.toString('utf8').trim();
  if (!text.startsWith(`${ENCRYPTED_JSON_PREFIX}.`)) {
    return { data: JSON.parse(text) as T, legacyPlaintext: true };
  }

  const [prefix, encodedIv, encodedAuthTag, encodedCiphertext] = text.split('.');
  if (prefix !== ENCRYPTED_JSON_PREFIX || !encodedIv || !encodedAuthTag || !encodedCiphertext) {
    throw new Error('Encrypted JSON payload is malformed.');
  }

  for (const secret of getJsonEncryptionSecrets()) {
    try {
      const decipher = crypto.createDecipheriv(
        'aes-256-gcm',
        deriveJsonEncryptionKey(secret),
        Buffer.from(encodedIv, 'base64url')
      );
      decipher.setAuthTag(Buffer.from(encodedAuthTag, 'base64url'));
      const plaintext = Buffer.concat([
        decipher.update(Buffer.from(encodedCiphertext, 'base64url')),
        decipher.final(),
      ]);

      return { data: JSON.parse(plaintext.toString('utf8')) as T, legacyPlaintext: false };
    } catch {
      // Try the next configured key so DATA_ENCRYPTION_KEY can be introduced safely.
    }
  }

  throw new Error('Encrypted JSON payload could not be authenticated.');
}

function parseCloudinaryUrl(): Partial<CloudinaryConfig> {
  const cloudinaryUrl = process.env.CLOUDINARY_URL;
  if (!cloudinaryUrl) return {};

  try {
    const parsed = new URL(cloudinaryUrl);
    if (parsed.protocol !== 'cloudinary:') return {};

    return {
      cloudName: parsed.hostname,
      apiKey: decodeURIComponent(parsed.username),
      apiSecret: decodeURIComponent(parsed.password),
    };
  } catch (error) {
    console.warn('[Cloudinary] Invalid CLOUDINARY_URL:', error);
    return {};
  }
}

function getCloudinaryConfig(): CloudinaryConfig | null {
  const fromUrl = parseCloudinaryUrl();
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || fromUrl.cloudName;
  const apiKey = process.env.CLOUDINARY_API_KEY || fromUrl.apiKey;
  const apiSecret = process.env.CLOUDINARY_API_SECRET || fromUrl.apiSecret;

  if (!cloudName || !apiKey || !apiSecret) return null;

  return { cloudName, apiKey, apiSecret };
}

function getCloudinaryRawUrl(publicIdWithExtension: string) {
  const config = getCloudinaryConfig();
  if (!config) return null;

  return `https://res.cloudinary.com/${config.cloudName}/raw/upload/${publicIdWithExtension}`;
}

function signUploadParams(params: Record<string, string>, apiSecret: string) {
  const signatureBase = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join('&');

  return crypto.createHash('sha1').update(`${signatureBase}${apiSecret}`).digest('hex');
}

function safePublicId(fileName: string) {
  const nameWithoutExtension = fileName.replace(/\.[a-zA-Z0-9]+$/, '');
  const safeName = nameWithoutExtension
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80);

  return `${Date.now()}-${safeName || 'product-image'}`;
}

function optimizedCloudinaryUrl(url: string) {
  return url.replace('/image/upload/', '/image/upload/c_limit,w_1200/f_auto/q_auto/');
}

export function cloudinaryStorageEnabled() {
  return Boolean(getCloudinaryConfig());
}

export async function uploadCloudinaryImageDataUrl(input: {
  imageDataUrl: string;
  imageFileName: string;
  folder?: string;
}) {
  const config = getCloudinaryConfig();
  if (!config) return null;

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const paramsToSign = {
    folder: input.folder || 'peaceful-taste/products',
    public_id: safePublicId(input.imageFileName),
    timestamp,
  };
  const signature = signUploadParams(paramsToSign, config.apiSecret);
  const body = new FormData();

  body.append('file', input.imageDataUrl);
  body.append('api_key', config.apiKey);
  body.append('folder', paramsToSign.folder);
  body.append('public_id', paramsToSign.public_id);
  body.append('timestamp', timestamp);
  body.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
    {
      method: 'POST',
      body,
    }
  );

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    throw new Error(`Cloudinary image upload failed: ${message}`);
  }

  const result = (await response.json()) as CloudinaryUploadResponse;
  const uploadedUrl = result.secure_url || result.url;

  if (!uploadedUrl) {
    throw new Error('Cloudinary image upload did not return a public image URL.');
  }

  return optimizedCloudinaryUrl(uploadedUrl);
}

export async function uploadCloudinaryRawBuffer(input: {
  publicIdWithExtension: string;
  data: Buffer;
  contentType: string;
}) {
  const config = getCloudinaryConfig();
  if (!config) return null;

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const paramsToSign = {
    invalidate: 'true',
    overwrite: 'true',
    public_id: input.publicIdWithExtension,
    timestamp,
  };
  const signature = signUploadParams(paramsToSign, config.apiSecret);
  const body = new FormData();
  const dataUrl = `data:${input.contentType};base64,${input.data.toString('base64')}`;

  body.append('file', dataUrl);
  body.append('api_key', config.apiKey);
  body.append('public_id', paramsToSign.public_id);
  body.append('timestamp', timestamp);
  body.append('overwrite', 'true');
  body.append('invalidate', 'true');
  body.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloudName}/raw/upload`,
    {
      method: 'POST',
      body,
    }
  );

  if (!response.ok) {
    const message = await response.text().catch(() => response.statusText);
    throw new Error(`Cloudinary raw upload failed: ${message}`);
  }

  return getCloudinaryRawUrl(input.publicIdWithExtension);
}

export async function uploadCloudinaryRawJson(input: {
  publicIdWithExtension: string;
  data: unknown;
}) {
  return uploadCloudinaryRawBuffer({
    publicIdWithExtension: input.publicIdWithExtension,
    data: encryptJsonPayload(input.data),
    contentType: 'application/octet-stream',
  });
}

export async function downloadCloudinaryRawBuffer(publicIdWithExtension: string) {
  const url = getCloudinaryRawUrl(publicIdWithExtension);
  if (!url) return null;

  const response = await fetch(url, {
    headers: {
      'cache-control': 'no-cache',
    },
  });

  if (!response.ok) return null;

  return Buffer.from(await response.arrayBuffer());
}

export async function downloadCloudinaryRawJson<T>(publicIdWithExtension: string) {
  const buffer = await downloadCloudinaryRawBuffer(publicIdWithExtension);
  if (!buffer) return null;

  const decoded = decryptJsonPayload<T>(buffer);

  if (decoded.legacyPlaintext) {
    try {
      await uploadCloudinaryRawJson({
        publicIdWithExtension,
        data: decoded.data,
      });
    } catch (error) {
      console.warn('[Cloudinary] Legacy JSON migration failed:', publicIdWithExtension, error);
    }
  }

  return decoded.data;
}
