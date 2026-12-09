import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  defaultCategories,
  defaultProducts,
  type Product,
  type ProductCategory,
} from '../client/src/lib/products';
import {
  blobStorageEnabled,
  downloadPrivateBlob,
  listPrivateBlobs,
  uploadPrivateJson,
  uploadPublicBlob,
} from './blob-storage';
import {
  cloudinaryStorageEnabled,
  downloadCloudinaryRawJson,
  uploadCloudinaryImageDataUrl,
  uploadCloudinaryRawJson,
} from './cloudinary-storage';
import { DEFAULT_ANNOUNCEMENT_TEXT } from '@shared/siteSettings';

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'peaceful-taste-data')
  : path.join(process.cwd(), 'data');

const CATALOG_FILE = path.join(DATA_DIR, 'catalog.json');
const CATALOG_CLOUDINARY_PUBLIC_ID = 'peaceful-taste/catalog/current.json';
const CATALOG_BLOB_PATH = 'catalog/catalog.json';
const CATALOG_BLOB_PREFIX = 'catalog/history/';
const CURRENT_CATALOG_VERSION = 2;

export interface SiteSettings {
  version: number;
  featuredStoryProductId: string;
  flashDealProductIds: string[];
  announcementText: string;
}

export interface ProductCatalog {
  categories: ProductCategory[];
  products: Product[];
  settings: SiteSettings;
}

const defaultSettings: SiteSettings = {
  version: CURRENT_CATALOG_VERSION,
  featuredStoryProductId: 'parfait-1',
  flashDealProductIds: ['parfait-1', 'pastries-6', 'zobo-1'],
  announcementText: DEFAULT_ANNOUNCEMENT_TEXT,
};

const defaultCatalog: ProductCatalog = {
  categories: defaultCategories,
  products: defaultProducts,
  settings: defaultSettings,
};

async function wait(ms: number) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

async function readCatalogFromBlob(): Promise<ProductCatalog | null> {
  let currentBlob = null;

  try {
    currentBlob = await downloadPrivateBlob(CATALOG_BLOB_PATH);
  } catch (error) {
    console.warn('[Catalog] Current blob read failed, checking snapshots:', error);
  }

  if (currentBlob) {
    try {
      return JSON.parse(currentBlob.buffer.toString('utf8')) as ProductCatalog;
    } catch (error) {
      console.error('[Catalog] Failed to parse current blob catalog:', error);
    }
  }

  try {
    const snapshots = await listPrivateBlobs(CATALOG_BLOB_PREFIX);
    const latestSnapshotPath = snapshots
      .sort((a, b) => new Date(b.uploadedAt).getTime() - new Date(a.uploadedAt).getTime())[0]?.pathname || null;

    if (!latestSnapshotPath) return null;

    const snapshotBlob = await downloadPrivateBlob(latestSnapshotPath);
    if (!snapshotBlob) return null;

    return JSON.parse(snapshotBlob.buffer.toString('utf8')) as ProductCatalog;
  } catch (error) {
    console.warn('[Catalog] Snapshot blob read failed, falling back to local catalog:', error);
    return null;
  }
}

async function readCatalogFromCloudinary(): Promise<ProductCatalog | null> {
  if (!cloudinaryStorageEnabled()) return null;

  try {
    return await downloadCloudinaryRawJson<ProductCatalog>(CATALOG_CLOUDINARY_PUBLIC_ID);
  } catch (error) {
    console.warn('[Catalog] Cloudinary catalog read failed, falling back:', error);
    return null;
  }
}

function normalizeCatalog(catalog: Partial<ProductCatalog>): ProductCatalog {
  const categoryMap = new Map(defaultCategories.map((category) => [category.id, category]));
  const productMap = new Map(defaultProducts.map((product) => [product.id, product]));

  const incomingCategories = Array.isArray(catalog.categories) ? catalog.categories : [];
  const incomingProducts = Array.isArray(catalog.products) ? catalog.products : [];
  const incomingSettings = catalog.settings ?? defaultSettings;

  const mergedCategories = incomingCategories.map((category) =>
    categoryMap.has(category.id)
      ? {
          ...categoryMap.get(category.id)!,
          ...category,
        }
      : category
  );
  const mergedCategoryIds = new Set(mergedCategories.map((category) => category.id));
  const requiredNewCategories = defaultCategories.filter((category) => category.id === 'quick-meals');
  const categoriesWithRequiredDefaults = [
    ...mergedCategories,
    ...requiredNewCategories.filter((category) => !mergedCategoryIds.has(category.id)),
  ];

  const mergedProducts = incomingProducts.map((product) =>
    productMap.has(product.id)
      ? {
          ...productMap.get(product.id)!,
          ...product,
        }
      : product
  );

  const settings: SiteSettings = {
    version: CURRENT_CATALOG_VERSION,
    featuredStoryProductId:
      incomingSettings.featuredStoryProductId || defaultSettings.featuredStoryProductId,
    flashDealProductIds:
      incomingSettings.flashDealProductIds?.length
        ? incomingSettings.flashDealProductIds
        : defaultSettings.flashDealProductIds,
    announcementText:
      incomingSettings.announcementText?.trim() || defaultSettings.announcementText,
  };

  const safeFeaturedId =
    mergedProducts.find((product) => product.id === settings.featuredStoryProductId)?.id ||
    mergedProducts[0]?.id ||
    defaultSettings.featuredStoryProductId;

  const safeFlashDeals = settings.flashDealProductIds.filter((productId, index, list) => {
    return (
      list.indexOf(productId) === index &&
      mergedProducts.some((product) => product.id === productId && product.isActive !== false)
    );
  });

  return {
    categories: [...categoriesWithRequiredDefaults].sort((a, b) => a.sortOrder - b.sortOrder),
    products: [...mergedProducts],
    settings: {
      ...settings,
      featuredStoryProductId: safeFeaturedId,
      flashDealProductIds:
        safeFlashDeals.length > 0
          ? safeFlashDeals
          : mergedProducts
              .filter((product) => product.isActive !== false)
              .slice(0, 3)
              .map((product) => product.id),
    },
  };
}

async function writeCatalog(catalog: ProductCatalog) {
  const normalized = normalizeCatalog(catalog);
  ensureDataDir();
  fs.writeFileSync(CATALOG_FILE, JSON.stringify(normalized, null, 2));

  if (cloudinaryStorageEnabled()) {
    await uploadCloudinaryRawJson({
      publicIdWithExtension: CATALOG_CLOUDINARY_PUBLIC_ID,
      data: normalized,
    });
  }

  if (blobStorageEnabled()) {
    const snapshotPath = `${CATALOG_BLOB_PREFIX}${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`;
    await uploadPrivateJson(CATALOG_BLOB_PATH, normalized);
    await uploadPrivateJson(snapshotPath, normalized);
  }

  return normalized;
}

export async function getCatalog(): Promise<ProductCatalog> {
  ensureDataDir();

  if (cloudinaryStorageEnabled()) {
    const cloudinaryCatalog = await readCatalogFromCloudinary();
    if (cloudinaryCatalog) {
      const normalized = normalizeCatalog(cloudinaryCatalog);
      fs.writeFileSync(CATALOG_FILE, JSON.stringify(normalized, null, 2));
      return normalized;
    }
  }

  if (blobStorageEnabled()) {
    const blobCatalog = await readCatalogFromBlob();
    if (blobCatalog) {
      const normalized = normalizeCatalog(blobCatalog);
      fs.writeFileSync(CATALOG_FILE, JSON.stringify(normalized, null, 2));
      if ((blobCatalog.settings?.version ?? 0) < CURRENT_CATALOG_VERSION) {
        await uploadPrivateJson(CATALOG_BLOB_PATH, normalized);
      }
      return normalized;
    }
  }

  if (fs.existsSync(CATALOG_FILE)) {
    try {
      const local = JSON.parse(fs.readFileSync(CATALOG_FILE, 'utf8')) as ProductCatalog;
      const normalized = normalizeCatalog(local);
      fs.writeFileSync(CATALOG_FILE, JSON.stringify(normalized, null, 2));
      return normalized;
    } catch (error) {
      console.error('[Catalog] Failed to parse local catalog:', error);
    }
  }

  return writeCatalog(defaultCatalog);
}

async function getCatalogWithRetry(
  predicate: (catalog: ProductCatalog) => boolean,
  options: { attempts?: number; delayMs?: number } = {}
) {
  const { attempts = 20, delayMs = 500 } = options;
  let catalog = await getCatalog();

  for (let attempt = 0; attempt < attempts; attempt += 1) {
    if (predicate(catalog)) {
      return catalog;
    }
    await wait(delayMs);
    catalog = await getCatalog();
  }

  return catalog;
}

export async function createCategory(input: { name: string; description: string }) {
  const catalog = await getCatalog();
  const baseId = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  let id = baseId || `category-${Date.now()}`;
  let counter = 1;

  while (catalog.categories.some((category) => category.id === id)) {
    id = `${baseId}-${counter}`;
    counter += 1;
  }

  const category: ProductCategory = {
    id,
    name: input.name,
    description: input.description,
    sortOrder: catalog.categories.length + 1,
  };

  const nextCatalog = await writeCatalog({
    ...catalog,
    categories: [...catalog.categories, category],
  });

  return { category, catalog: nextCatalog };
}

export async function deleteCategory(categoryId: string) {
  const catalog = await getCatalog();

  const nextCatalog = await writeCatalog({
    ...catalog,
    categories: catalog.categories
      .filter((category) => category.id !== categoryId)
      .map((category, index) => ({ ...category, sortOrder: index + 1 })),
    products: catalog.products.filter((product) => product.categoryId !== categoryId),
    settings: {
      ...catalog.settings,
      flashDealProductIds: catalog.settings.flashDealProductIds.filter(
        (productId) => catalog.products.find((product) => product.id === productId)?.categoryId !== categoryId
      ),
    },
  });

  return nextCatalog;
}

async function resolveProductImage(input: {
  imageUrl?: string;
  imageDataUrl?: string;
  imageFileName?: string;
}) {
  let image = input.imageUrl?.trim() || '';

  if (!image && input.imageDataUrl && input.imageFileName) {
    const dataUrlMatch = input.imageDataUrl.match(/^data:(.+?);base64,(.+)$/);
    if (!dataUrlMatch) {
      throw new Error('Image upload must be a valid data URL.');
    }

    const [, mimeType, base64Content] = dataUrlMatch;
    const cloudinaryImage = await uploadCloudinaryImageDataUrl({
      imageDataUrl: input.imageDataUrl,
      imageFileName: input.imageFileName,
    });

    if (cloudinaryImage) {
      return cloudinaryImage;
    }

    const safeFileName = input.imageFileName.replace(/[^a-zA-Z0-9._-]/g, '-');
    const pathname = `catalog/products/${Date.now()}-${safeFileName}`;
    const blob = await uploadPublicBlob(pathname, Buffer.from(base64Content, 'base64'), mimeType);

    if (blob?.url) {
      return blob.url;
    }

    throw new Error(
      cloudinaryStorageEnabled()
        ? 'Image upload failed. Please retry, or check the Cloudinary configuration.'
        : 'Image upload storage is not configured. Please add Cloudinary credentials to Vercel before uploading product images.'
    );
  }

  return image;
}

function trimTo(value: string, maxLength: number) {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}…`;
}

function inferIngredients(name: string, categoryName: string, description: string) {
  const text = `${name} ${categoryName} ${description}`.toLowerCase();
  if (text.includes('parfait')) return 'Yoghurt, granola, fresh fruit toppings, cream or honey where selected';
  if (text.includes('yoghurt') || text.includes('yogurt')) return 'Milk, starter culture, sweetener, flavouring where selected';
  if (text.includes('zobo')) return 'Hibiscus leaves, ginger, pineapple or spices where selected, sweetener';
  if (text.includes('tiger')) return 'Tiger nuts, dates, coconut or spices where selected, water';
  if (text.includes('cake')) return 'Cake sponge, cream or buttercream, sugar, eggs, flour, flavouring';
  if (text.includes('puff')) return 'Flour, yeast, sugar, nutmeg, oil';
  if (text.includes('pie') || text.includes('pastr') || text.includes('chin')) return 'Flour, butter or margarine, seasoned filling or spices, sugar where selected';
  if (text.includes('rice')) return 'Rice, vegetables, seasoning, protein option where selected';
  if (text.includes('soup')) return 'Fresh vegetables or soup base, seasoning, protein option where selected, palm oil where applicable';
  return 'Fresh ingredients, Peaceful Taste seasoning, customer-selected options where applicable';
}

function buildProductDefaults(input: {
  name: string;
  categoryName: string;
  size?: string;
  description: string;
}) {
  const sizeText = input.size?.trim() ? ` ${input.size.trim()}` : '';
  return {
    seoTitle: trimTo(`${input.name}${sizeText} | ${input.categoryName} Delivery in Magboro and Lagos`, 150),
    metaDescription: trimTo(
      `${input.description} Order ${input.name}${sizeText} from Peaceful Taste with next-day delivery to Magboro, Arepo, Ibafo, Mowe and Lagos.`,
      155
    ),
    ingredients: inferIngredients(input.name, input.categoryName, input.description),
    deliveryNotes:
      'Next-day delivery only. Order before 6:00 PM where possible. Keep chilled products refrigerated after delivery and provide a complete address with landmark.',
    imageAltText: trimTo(`${input.name}${sizeText} by Peaceful Taste for Nigerian food delivery`, 150),
  };
}

export async function createProduct(input: {
  name: string;
  categoryId: string;
  price: number;
  imageUrl?: string;
  imageDataUrl?: string;
  imageFileName?: string;
  description: string;
  size?: string;
  isBestSeller?: boolean;
  isNew?: boolean;
  isActive?: boolean;
  slug?: string;
  seoTitle?: string;
  metaDescription?: string;
  ingredients?: string;
  deliveryNotes?: string;
  imageAltText?: string;
  whatsappCta?: string;
  relatedProductIds?: string[];
  stockStatus?: Product['stockStatus'];
  workflowStatus?: Product['workflowStatus'];
  createdBy?: string;
  submittedBy?: string;
}) {
  const catalog = await getCatalogWithRetry((currentCatalog) =>
    currentCatalog.categories.some((category) => category.id === input.categoryId)
  );
  const image = await resolveProductImage(input);

  if (!catalog.categories.some((category) => category.id === input.categoryId)) {
    throw new Error('Category not found.');
  }
  const categoryName = catalog.categories.find((category) => category.id === input.categoryId)?.name || 'fresh Nigerian food';
  const defaults = buildProductDefaults({
    name: input.name,
    categoryName,
    size: input.size,
    description: input.description,
  });

  const baseId = input.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  let id = baseId || `product-${Date.now()}`;
  let counter = 1;

  while (catalog.products.some((product) => product.id === id)) {
    id = `${baseId}-${counter}`;
    counter += 1;
  }

  const product: Product = {
    id,
    name: input.name,
    categoryId: input.categoryId,
    price: input.price,
    image,
    description: input.description,
    size: input.size?.trim() || undefined,
    isBestSeller: Boolean(input.isBestSeller),
    isNew: Boolean(input.isNew),
    isActive: input.isActive ?? true,
    slug: input.slug?.trim() || id,
    seoTitle: input.seoTitle?.trim() || defaults.seoTitle,
    metaDescription: input.metaDescription?.trim() || defaults.metaDescription,
    ingredients: input.ingredients?.trim() || defaults.ingredients,
    deliveryNotes: input.deliveryNotes?.trim() || defaults.deliveryNotes,
    imageAltText: input.imageAltText?.trim() || defaults.imageAltText,
    whatsappCta: input.whatsappCta?.trim() || undefined,
    relatedProductIds: input.relatedProductIds ?? [],
    stockStatus: input.stockStatus ?? 'in_stock',
    workflowStatus: input.workflowStatus ?? 'published',
    createdBy: input.createdBy,
    submittedBy: input.submittedBy,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const nextCatalog = await writeCatalog({
    ...catalog,
    products: [...catalog.products, product],
  });

  return { product, catalog: nextCatalog };
}

export async function updateProduct(input: {
  productId: string;
  name: string;
  categoryId: string;
  price: number;
  clearImage?: boolean;
  imageUrl?: string;
  imageDataUrl?: string;
  imageFileName?: string;
  description: string;
  size?: string;
  isBestSeller?: boolean;
  isNew?: boolean;
  isActive?: boolean;
  slug?: string;
  seoTitle?: string;
  metaDescription?: string;
  ingredients?: string;
  deliveryNotes?: string;
  imageAltText?: string;
  whatsappCta?: string;
  relatedProductIds?: string[];
  stockStatus?: Product['stockStatus'];
  workflowStatus?: Product['workflowStatus'];
  updatedBy?: string;
  submittedBy?: string;
  approvedBy?: string;
  rejectedBy?: string;
  rejectionReason?: string;
}) {
  const catalog = await getCatalogWithRetry((currentCatalog) =>
    currentCatalog.products.some((product) => product.id === input.productId)
  );
  const existingProduct = catalog.products.find((product) => product.id === input.productId);
  const categoryName = catalog.categories.find((category) => category.id === input.categoryId)?.name || 'fresh Nigerian food';
  const defaults = buildProductDefaults({
    name: input.name,
    categoryName,
    size: input.size,
    description: input.description,
  });
  const image = input.clearImage
    ? ''
    : input.imageDataUrl || input.imageUrl?.trim()
    ? await resolveProductImage(input)
    : existingProduct?.image;

  const updatedProduct: Product = {
    ...(existingProduct ?? {
      id: input.productId,
    }),
    name: input.name,
    categoryId: input.categoryId,
    price: input.price,
    image: image ?? '',
    description: input.description,
    size: input.size?.trim() || undefined,
    isBestSeller: Boolean(input.isBestSeller),
    isNew: Boolean(input.isNew),
    isActive: input.isActive ?? true,
    slug: input.slug?.trim() || existingProduct?.slug || input.productId,
    seoTitle: input.seoTitle?.trim() || existingProduct?.seoTitle || defaults.seoTitle,
    metaDescription: input.metaDescription?.trim() || existingProduct?.metaDescription || defaults.metaDescription,
    ingredients: input.ingredients?.trim() || existingProduct?.ingredients || defaults.ingredients,
    deliveryNotes: input.deliveryNotes?.trim() || existingProduct?.deliveryNotes || defaults.deliveryNotes,
    imageAltText: input.imageAltText?.trim() || existingProduct?.imageAltText || defaults.imageAltText,
    whatsappCta: input.whatsappCta?.trim() || existingProduct?.whatsappCta,
    relatedProductIds: input.relatedProductIds ?? existingProduct?.relatedProductIds ?? [],
    stockStatus: input.stockStatus ?? existingProduct?.stockStatus ?? 'in_stock',
    workflowStatus: input.workflowStatus ?? existingProduct?.workflowStatus ?? 'published',
    createdBy: existingProduct?.createdBy,
    submittedBy: input.submittedBy ?? existingProduct?.submittedBy,
    approvedBy: input.approvedBy ?? existingProduct?.approvedBy,
    rejectedBy: input.rejectedBy ?? existingProduct?.rejectedBy,
    rejectionReason: input.rejectionReason ?? existingProduct?.rejectionReason,
    createdAt: existingProduct?.createdAt ?? new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    updatedBy: input.updatedBy,
  };

  const nextCatalog = await writeCatalog({
    ...catalog,
    products: existingProduct
      ? catalog.products.map((product) =>
          product.id === input.productId ? updatedProduct : product
        )
      : [...catalog.products, updatedProduct],
  });

  return { product: updatedProduct, catalog: nextCatalog };
}

export async function deleteProduct(productId: string) {
  const catalog = await getCatalog();

  const nextCatalog = await writeCatalog({
    ...catalog,
    products: catalog.products.filter((product) => product.id !== productId),
    settings: {
      ...catalog.settings,
      featuredStoryProductId:
        catalog.settings.featuredStoryProductId === productId
          ? catalog.products.find((product) => product.id !== productId)?.id || defaultSettings.featuredStoryProductId
          : catalog.settings.featuredStoryProductId,
      flashDealProductIds: catalog.settings.flashDealProductIds.filter((id) => id !== productId),
    },
  });

  return nextCatalog;
}

export async function updateSiteSettings(input: {
  featuredStoryProductId: string;
  flashDealProductIds: string[];
  announcementText: string;
}) {
  const requiredProductIds = [input.featuredStoryProductId, ...input.flashDealProductIds];
  const catalog = await getCatalogWithRetry((currentCatalog) =>
    requiredProductIds.every((productId) =>
      currentCatalog.products.some((product) => product.id === productId)
    )
  );

  const hasAllProducts = requiredProductIds.every((productId) =>
    catalog.products.some((product) => product.id === productId)
  );

  if (!hasAllProducts) {
    throw new Error('One or more selected products are not available yet. Please retry in a moment.');
  }

  const nextCatalog = await writeCatalog({
    ...catalog,
    settings: {
      ...catalog.settings,
      featuredStoryProductId: input.featuredStoryProductId,
      flashDealProductIds: input.flashDealProductIds,
      announcementText: input.announcementText.trim(),
    },
  });

  return nextCatalog.settings;
}

export async function clearAllProductImages() {
  const catalog = await getCatalog();

  const nextCatalog = await writeCatalog({
    ...catalog,
    products: catalog.products.map((product) => ({
      ...product,
      image: '',
    })),
  });

  return nextCatalog;
}

export async function clearProductImage(productId: string) {
  const catalog = await getCatalogWithRetry((currentCatalog) =>
    currentCatalog.products.some((product) => product.id === productId)
  );

  const nextCatalog = await writeCatalog({
    ...catalog,
    products: catalog.products.map((product) =>
      product.id === productId
        ? {
            ...product,
            image: '',
          }
        : product
    ),
  });

  return nextCatalog;
}

export async function updateProductWorkflow(input: {
  productId: string;
  workflowStatus: Product['workflowStatus'];
  isActive?: boolean;
  approvedBy?: string;
  rejectedBy?: string;
  rejectionReason?: string;
}) {
  const catalog = await getCatalogWithRetry((currentCatalog) =>
    currentCatalog.products.some((product) => product.id === input.productId)
  );

  const timestamp = new Date().toISOString();
  const nextCatalog = await writeCatalog({
    ...catalog,
    products: catalog.products.map((product) =>
      product.id === input.productId
        ? {
            ...product,
            workflowStatus: input.workflowStatus,
            isActive: input.isActive ?? product.isActive,
            approvedBy: input.approvedBy ?? product.approvedBy,
            approvedAt: input.approvedBy ? timestamp : product.approvedAt,
            rejectedBy: input.rejectedBy ?? product.rejectedBy,
            rejectedAt: input.rejectedBy ? timestamp : product.rejectedAt,
            rejectionReason: input.rejectionReason ?? product.rejectionReason,
            updatedAt: timestamp,
          }
        : product
    ),
  });

  return nextCatalog.products.find((product) => product.id === input.productId);
}
