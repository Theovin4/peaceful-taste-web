import crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { ENV } from './_core/env';
import {
  cloudinaryStorageEnabled,
  downloadCloudinaryRawJson,
  uploadCloudinaryImageDataUrl,
  uploadCloudinaryRawJson,
} from './cloudinary-storage';
import { getCatalog } from './catalog-storage';

export type AdminRole = 'super_admin' | 'admin' | 'moderator' | 'content_manager';
export type AdminStatus = 'active' | 'suspended' | 'deleted';
export type WorkflowStatus = 'draft' | 'pending_review' | 'approved' | 'published' | 'scheduled' | 'rejected';
export type AuditAction =
  | 'login'
  | 'logout'
  | 'failed_login'
  | 'moderator_created'
  | 'moderator_updated'
  | 'moderator_suspended'
  | 'moderator_reactivated'
  | 'moderator_deleted'
  | 'product_created'
  | 'product_updated'
  | 'product_deleted'
  | 'product_approved'
  | 'product_rejected'
  | 'category_created'
  | 'category_deleted'
  | 'site_settings_updated'
  | 'article_created'
  | 'article_updated'
  | 'article_approved'
  | 'article_published'
  | 'article_rejected'
  | 'image_uploaded'
  | 'role_changed';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: AdminStatus;
  passwordHash?: string;
  lastLoginAt?: string;
  productsAdded: number;
  articlesCreated: number;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: AdminRole;
  action: AuditAction;
  entityType: 'auth' | 'moderator' | 'product' | 'category' | 'article' | 'settings' | 'security';
  entityId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface DashboardNotification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'danger';
  title: string;
  message: string;
  createdAt: string;
  readBy: string[];
}

export interface AdminArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
  featuredImage: string;
  imageAltText: string;
  seoTitle: string;
  metaDescription: string;
  status: WorkflowStatus;
  createdBy: string;
  updatedBy: string;
  approvedBy?: string;
  rejectedBy?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
  approvedAt?: string;
  rejectedAt?: string;
  publishedAt?: string;
  scheduledFor?: string;
}

interface ManagementStore {
  version: number;
  users: AdminUser[];
  auditLogs: AuditLogEntry[];
  notifications: DashboardNotification[];
  articles: AdminArticle[];
}

export type AdminActor = Pick<AdminUser, 'id' | 'name' | 'email' | 'role'>;

const DATA_DIR = process.env.VERCEL
  ? path.join(os.tmpdir(), 'peaceful-taste-data')
  : path.join(process.cwd(), 'data');
const MANAGEMENT_FILE = path.join(DATA_DIR, 'admin-management.json');
const MANAGEMENT_CLOUDINARY_PUBLIC_ID = 'peaceful-taste/admin/management.json';
const STORE_VERSION = 1;
const PASSWORD_PREFIX = 'scrypt';
const CACHE_TTL_MS = 1000 * 30;
const FALLBACK_BLOG_IMAGE =
  'https://d2xsxph8kpxj0f.cloudfront.net/310519663417086272/fTUGaCUm9YQhQkvWWi8FLU/peaceful-taste-logo_09e2b0c8.jpg';
let managementCache: ManagementStore | null = null;
let managementCacheLoadedAt = 0;

function now() {
  return new Date().toISOString();
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 90);
}

function trimTo(value: string, maxLength: number) {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}…`;
}

function inferArticleCategory(title: string, excerpt: string, content: string) {
  const text = `${title} ${excerpt} ${content}`.toLowerCase();
  if (text.includes('cake')) return 'Cakes';
  if (text.includes('parfait')) return 'Parfait';
  if (text.includes('zobo') || text.includes('yoghurt') || text.includes('tiger')) return 'Drinks';
  if (text.includes('pastry') || text.includes('puff') || text.includes('pie') || text.includes('snack')) return 'Pastries and Snacks';
  if (text.includes('delivery')) return 'Delivery Tips';
  return 'Nigerian Food Tips';
}

function buildArticleDefaults(input: { title: string; excerpt: string; content: string }) {
  const category = inferArticleCategory(input.title, input.excerpt, input.content);
  const tags = new Set([
    category,
    'Peaceful Taste',
    'Nigerian food',
    'Magboro',
    'Arepo',
    'Ibafo',
    'Mowe',
    'Lagos',
  ]);
  const text = `${input.title} ${input.excerpt} ${input.content}`.toLowerCase();

  [
    ['Parfait', ['parfait']],
    ['Yoghurt', ['yoghurt', 'yogurt']],
    ['Zobo', ['zobo']],
    ['Tiger nut drink', ['tiger nut', 'tigernut']],
    ['Pastries', ['pastry', 'pastries', 'meat pie', 'fish pie', 'chin-chin', 'chin chin']],
    ['Puff puff', ['puff puff', 'puff-puff']],
    ['Cakes', ['cake', 'cakes']],
  ].forEach(([tag, terms]) => {
    if ((terms as string[]).some((term) => text.includes(term))) tags.add(tag as string);
  });

  return {
    category,
    tags: Array.from(tags).slice(0, 8),
    seoTitle: trimTo(`${input.title} | Peaceful Taste Nigerian Food Blog`, 150),
    metaDescription: trimTo(`${input.excerpt} Read Peaceful Taste food tips for Magboro, Arepo, Ibafo, Mowe and Lagos customers.`, 155),
    imageAltText: trimTo(`${input.title} article by Peaceful Taste`, 150),
  };
}

function articleImageTerms(title: string, excerpt: string, content: string) {
  const text = `${title} ${excerpt} ${content}`.toLowerCase();
  const termGroups = [
    ['parfait', 'fruit parfait', 'cup'],
    ['yoghurt', 'yogurt', 'drink', 'bottle'],
    ['zobo', 'hibiscus', 'drink', 'bottle'],
    ['tiger nut', 'tigernut', 'drink', 'bottle'],
    ['cake', 'cakes', 'birthday', 'celebration'],
    ['puff puff', 'puff-puff', 'snack'],
    ['pastry', 'pastries', 'meat pie', 'fish pie', 'chin chin', 'chin-chin', 'shawarma', 'snack'],
    ['rice', 'jollof', 'fried rice', 'food', 'meal'],
    ['soup', 'swallow', 'food', 'meal'],
    ['delivery', 'order', 'lagos', 'magboro', 'ibafo', 'mowe'],
  ];

  const matched = new Set<string>();
  termGroups.forEach((group) => {
    if (group.some((term) => text.includes(term))) {
      group.forEach((term) => matched.add(term));
    }
  });

  if (!matched.size) {
    text
      .split(/[^a-z0-9-]+/)
      .filter((term) => term.length > 3)
      .slice(0, 12)
      .forEach((term) => matched.add(term));
  }

  return Array.from(matched);
}

async function resolveAutomaticArticleImage(input: {
  title: string;
  excerpt: string;
  content: string;
  category?: string;
}) {
  try {
    const catalog = await getCatalog();
    const categoryNames = new Map(catalog.categories.map((category) => [category.id, category.name]));
    const terms = articleImageTerms(input.title, input.excerpt, input.content);
    const candidates = catalog.products.filter((product) => product.image && product.isActive !== false);

    if (!candidates.length) return FALLBACK_BLOG_IMAGE;

    const scored = candidates
      .map((product) => {
        const categoryName = categoryNames.get(product.categoryId) || '';
        const haystack = `${product.name} ${categoryName} ${product.description} ${product.size || ''}`.toLowerCase();
        const score = terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
        return { product, score };
      })
      .sort((a, b) => b.score - a.score);

    return scored[0]?.product.image || candidates[0].image || FALLBACK_BLOG_IMAGE;
  } catch (error) {
    console.warn('[AdminManagement] Failed to resolve automatic article image:', error);
    return FALLBACK_BLOG_IMAGE;
  }
}

function createId(prefix: string) {
  return `${prefix}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
}

function getDefaultSuperAdmin(): AdminUser {
  const timestamp = now();
  return {
    id: 'super-admin',
    name: 'Peaceful Taste Owner',
    email: ENV.ownerEmail || 'queenofpeace323@gmail.com',
    role: 'super_admin',
    status: 'active',
    productsAdded: 0,
    articlesCreated: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

function normalizeStore(store?: Partial<ManagementStore> | null): ManagementStore {
  const users = Array.isArray(store?.users) ? store!.users : [];
  const hasSuperAdmin = users.some((user) => user.role === 'super_admin' && user.status !== 'deleted');

  return {
    version: STORE_VERSION,
    users: hasSuperAdmin ? users : [getDefaultSuperAdmin(), ...users],
    auditLogs: Array.isArray(store?.auditLogs) ? store!.auditLogs.slice(-1000) : [],
    notifications: Array.isArray(store?.notifications) ? store!.notifications.slice(-200) : [],
    articles: Array.isArray(store?.articles) ? store!.articles : [],
  };
}

async function readStoreFromCloudinary() {
  if (!cloudinaryStorageEnabled()) return null;

  try {
    return await downloadCloudinaryRawJson<ManagementStore>(MANAGEMENT_CLOUDINARY_PUBLIC_ID);
  } catch (error) {
    console.warn('[AdminManagement] Cloudinary read failed:', error);
    return null;
  }
}

async function writeStore(store: ManagementStore) {
  const normalized = normalizeStore(store);
  managementCache = normalized;
  managementCacheLoadedAt = Date.now();
  ensureDataDir();
  fs.writeFileSync(MANAGEMENT_FILE, JSON.stringify(normalized, null, 2));

  if (cloudinaryStorageEnabled()) {
    await uploadCloudinaryRawJson({
      publicIdWithExtension: MANAGEMENT_CLOUDINARY_PUBLIC_ID,
      data: normalized,
    });
  }

  return normalized;
}

export async function getManagementStore() {
  ensureDataDir();

  if (managementCache && Date.now() - managementCacheLoadedAt < CACHE_TTL_MS) {
    return managementCache;
  }

  const cloudinaryStore = await readStoreFromCloudinary();
  if (cloudinaryStore) {
    const normalized = normalizeStore(cloudinaryStore);
    managementCache = normalized;
    managementCacheLoadedAt = Date.now();
    fs.writeFileSync(MANAGEMENT_FILE, JSON.stringify(normalized, null, 2));
    return normalized;
  }

  if (fs.existsSync(MANAGEMENT_FILE)) {
    try {
      const normalized = normalizeStore(JSON.parse(fs.readFileSync(MANAGEMENT_FILE, 'utf8')) as ManagementStore);
      managementCache = normalized;
      managementCacheLoadedAt = Date.now();
      return normalized;
    } catch (error) {
      console.warn('[AdminManagement] Local store read failed:', error);
    }
  }

  return writeStore(normalizeStore(null));
}

function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${PASSWORD_PREFIX}:${salt}:${derived}`;
}

function verifyPassword(password: string, passwordHash?: string) {
  if (!passwordHash) return false;
  const [prefix, salt, stored] = passwordHash.split(':');
  if (prefix !== PASSWORD_PREFIX || !salt || !stored) return false;

  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuffer = Buffer.from(stored, 'hex');
  return storedBuffer.length === derived.length && crypto.timingSafeEqual(storedBuffer, derived);
}

export async function findAdminUserById(userId: string) {
  const store = await getManagementStore();
  return store.users.find((user) => user.id === userId && user.status !== 'deleted') || null;
}

export async function verifyManagedAdminLogin(input: { email?: string; password: string }) {
  if (!input.email) return null;

  const email = input.email.trim().toLowerCase();
  const store = await getManagementStore();
  const user = store.users.find((item) => item.email.toLowerCase() === email && item.status !== 'deleted');
  if (!user || user.status !== 'active' || !verifyPassword(input.password, user.passwordHash)) {
    return null;
  }

  const updatedUser = {
    ...user,
    lastLoginAt: now(),
    updatedAt: now(),
  };

  await writeStore({
    ...store,
    users: store.users.map((item) => (item.id === user.id ? updatedUser : item)),
  });

  return updatedUser;
}

export async function getLegacySuperAdmin() {
  const store = await getManagementStore();
  const superAdmin = store.users.find((user) => user.role === 'super_admin' && user.status === 'active') || getDefaultSuperAdmin();
  return {
    ...superAdmin,
    role: 'super_admin' as const,
    status: 'active' as const,
  };
}

export async function listAdminUsers() {
  const store = await getManagementStore();
  return store.users
    .filter((user) => user.status !== 'deleted')
    .map(({ passwordHash, ...safeUser }) => safeUser)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function incrementAdminUserStats(input: {
  userId: string;
  productsAdded?: number;
  articlesCreated?: number;
}) {
  const store = await getManagementStore();
  await writeStore({
    ...store,
    users: store.users.map((user) =>
      user.id === input.userId
        ? {
            ...user,
            productsAdded: user.productsAdded + (input.productsAdded ?? 0),
            articlesCreated: user.articlesCreated + (input.articlesCreated ?? 0),
            updatedAt: now(),
          }
        : user
    ),
  });
}

export async function createAdminUser(input: {
  name: string;
  email: string;
  role: Exclude<AdminRole, 'super_admin'>;
  password: string;
  actor: AdminActor;
  request?: { ipAddress?: string; userAgent?: string };
}) {
  const store = await getManagementStore();
  const email = input.email.trim().toLowerCase();

  if (store.users.some((user) => user.email.toLowerCase() === email && user.status !== 'deleted')) {
    throw new Error('A moderator/admin with this email already exists.');
  }

  const timestamp = now();
  const user: AdminUser = {
    id: createId('user'),
    name: input.name.trim(),
    email,
    role: input.role,
    status: 'active',
    passwordHash: hashPassword(input.password),
    productsAdded: 0,
    articlesCreated: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  const next = await writeStore({
    ...store,
    users: [...store.users, user],
  });

  await addAuditLog({
    actor: input.actor,
    action: 'moderator_created',
    entityType: 'moderator',
    entityId: user.id,
    summary: `${input.actor.name} created ${user.role} ${user.email}.`,
    metadata: { role: user.role, status: user.status },
    request: input.request,
  });

  await addNotification({
    type: 'info',
    title: 'Moderator created',
    message: `${user.name} was added as ${user.role.replace('_', ' ')}.`,
  });

  return {
    user: next.users.find((item) => item.id === user.id)!,
  };
}

export async function updateAdminUser(input: {
  userId: string;
  name: string;
  email: string;
  role: AdminRole;
  password?: string;
  actor: AdminActor;
  request?: { ipAddress?: string; userAgent?: string };
}) {
  const store = await getManagementStore();
  const existing = store.users.find((user) => user.id === input.userId && user.status !== 'deleted');
  if (!existing) throw new Error('User not found.');
  if (existing.role === 'super_admin' && input.actor.role !== 'super_admin') {
    throw new Error('Only the super admin can edit a super admin account.');
  }

  const email = input.email.trim().toLowerCase();
  if (store.users.some((user) => user.id !== input.userId && user.email.toLowerCase() === email && user.status !== 'deleted')) {
    throw new Error('Another admin user already uses this email.');
  }

  const nextUser: AdminUser = {
    ...existing,
    name: input.name.trim(),
    email,
    role: existing.role === 'super_admin' ? 'super_admin' : input.role,
    passwordHash: input.password ? hashPassword(input.password) : existing.passwordHash,
    updatedAt: now(),
  };

  const next = await writeStore({
    ...store,
    users: store.users.map((user) => (user.id === input.userId ? nextUser : user)),
  });

  await addAuditLog({
    actor: input.actor,
    action: existing.role !== nextUser.role ? 'role_changed' : 'moderator_updated',
    entityType: 'moderator',
    entityId: nextUser.id,
    summary: `${input.actor.name} updated ${nextUser.email}.`,
    metadata: { previousRole: existing.role, nextRole: nextUser.role },
    request: input.request,
  });

  return {
    user: next.users.find((user) => user.id === input.userId)!,
  };
}

export async function setAdminUserStatus(input: {
  userId: string;
  status: Exclude<AdminStatus, 'deleted'> | 'deleted';
  actor: AdminActor;
  request?: { ipAddress?: string; userAgent?: string };
}) {
  const store = await getManagementStore();
  const existing = store.users.find((user) => user.id === input.userId);
  if (!existing) throw new Error('User not found.');
  if (existing.role === 'super_admin') {
    throw new Error('Super admin accounts cannot be suspended or deleted from this dashboard.');
  }

  const nextUser: AdminUser = {
    ...existing,
    status: input.status,
    deletedAt: input.status === 'deleted' ? now() : existing.deletedAt,
    updatedAt: now(),
  };
  const action =
    input.status === 'active'
      ? 'moderator_reactivated'
      : input.status === 'suspended'
        ? 'moderator_suspended'
        : 'moderator_deleted';

  const next = await writeStore({
    ...store,
    users: store.users.map((user) => (user.id === input.userId ? nextUser : user)),
  });

  await addAuditLog({
    actor: input.actor,
    action,
    entityType: 'moderator',
    entityId: nextUser.id,
    summary: `${input.actor.name} changed ${nextUser.email} status to ${input.status}.`,
    request: input.request,
  });

  await addNotification({
    type: input.status === 'active' ? 'success' : 'warning',
    title: `Moderator ${input.status}`,
    message: `${nextUser.name} is now ${input.status}.`,
  });

  return {
    user: next.users.find((user) => user.id === input.userId)!,
  };
}

export async function addAuditLog(input: {
  actor: AdminActor;
  action: AuditAction;
  entityType: AuditLogEntry['entityType'];
  entityId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
  request?: { ipAddress?: string; userAgent?: string };
}) {
  const store = await getManagementStore();
  const entry: AuditLogEntry = {
    id: createId('log'),
    actorId: input.actor.id,
    actorName: input.actor.name,
    actorEmail: input.actor.email,
    actorRole: input.actor.role,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    summary: input.summary,
    metadata: input.metadata,
    ipAddress: input.request?.ipAddress,
    userAgent: input.request?.userAgent,
    createdAt: now(),
  };

  await writeStore({
    ...store,
    auditLogs: [...store.auditLogs, entry].slice(-1000),
  });

  return entry;
}

export async function listAuditLogs(input: { search?: string; action?: string; actorId?: string; limit?: number } = {}) {
  const store = await getManagementStore();
  const search = input.search?.trim().toLowerCase() || '';
  const limit = input.limit ?? 150;

  return store.auditLogs
    .filter((entry) => {
      if (input.action && entry.action !== input.action) return false;
      if (input.actorId && entry.actorId !== input.actorId) return false;
      if (!search) return true;
      return `${entry.actorName} ${entry.actorEmail} ${entry.action} ${entry.summary} ${entry.entityType}`
        .toLowerCase()
        .includes(search);
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, limit);
}

export async function addNotification(input: {
  type: DashboardNotification['type'];
  title: string;
  message: string;
}) {
  const store = await getManagementStore();
  const notification: DashboardNotification = {
    id: createId('notice'),
    type: input.type,
    title: input.title,
    message: input.message,
    readBy: [],
    createdAt: now(),
  };

  await writeStore({
    ...store,
    notifications: [...store.notifications, notification].slice(-200),
  });

  return notification;
}

export async function listNotifications() {
  const store = await getManagementStore();
  return store.notifications.sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 50);
}

function normalizeScheduledFor(value?: string) {
  if (!value) return undefined;
  const scheduledDate = new Date(value);
  if (Number.isNaN(scheduledDate.getTime())) {
    throw new Error('Scheduled publish date is invalid.');
  }
  return scheduledDate.toISOString();
}

function requireFutureSchedule(value?: string) {
  const scheduledFor = normalizeScheduledFor(value);
  if (!scheduledFor) {
    throw new Error('Choose a publish date and time for scheduled articles.');
  }

  if (new Date(scheduledFor).getTime() <= Date.now()) {
    throw new Error('Scheduled publish date must be in the future.');
  }

  return scheduledFor;
}

export async function publishDueScheduledArticles() {
  const store = await getManagementStore();
  const timestamp = now();
  const dueArticles = store.articles.filter((article) => {
    if (article.status !== 'scheduled' || !article.scheduledFor) return false;
    return new Date(article.scheduledFor).getTime() <= Date.now();
  });

  if (!dueArticles.length) return [];

  const dueIds = new Set(dueArticles.map((article) => article.id));
  const auditLogs: AuditLogEntry[] = dueArticles.map((article) => ({
    id: createId('log'),
    actorId: 'system-scheduler',
    actorName: 'Peaceful Taste Scheduler',
    actorEmail: 'system@peacefultaste',
    actorRole: 'super_admin',
    action: 'article_published',
    entityType: 'article',
    entityId: article.id,
    summary: `Scheduled article "${article.title}" was automatically published.`,
    metadata: { slug: article.slug, scheduledFor: article.scheduledFor },
    createdAt: timestamp,
  }));

  const notifications: DashboardNotification[] = dueArticles.map((article) => ({
    id: createId('notice'),
    type: 'success',
    title: 'Scheduled article published',
    message: `"${article.title}" is now live on the blog.`,
    createdAt: timestamp,
    readBy: [],
  }));

  await writeStore({
    ...store,
    articles: store.articles.map((article) =>
      dueIds.has(article.id)
        ? {
            ...article,
            status: 'published',
            updatedAt: timestamp,
            publishedAt: timestamp,
            scheduledFor: article.scheduledFor,
          }
        : article
    ),
    auditLogs: [...store.auditLogs, ...auditLogs].slice(-1000),
    notifications: [...store.notifications, ...notifications].slice(-200),
  });

  return dueArticles.map((article) => article.id);
}

export async function createArticle(input: {
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags?: string[];
  featuredImage?: string;
  featuredImageDataUrl?: string;
  featuredImageFileName?: string;
  imageAltText?: string;
  seoTitle?: string;
  metaDescription?: string;
  status: WorkflowStatus;
  scheduledFor?: string;
  actor: AdminActor;
  request?: { ipAddress?: string; userAgent?: string };
}) {
  const store = await getManagementStore();
  const baseSlug = slugify(input.title) || `article-${Date.now()}`;
  let slug = baseSlug;
  let counter = 1;

  while (store.articles.some((article) => article.slug === slug)) {
    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }

  const timestamp = now();
  const scheduledFor = input.status === 'scheduled' ? requireFutureSchedule(input.scheduledFor) : undefined;
  let featuredImage = input.featuredImage?.trim() || '';

  if (input.featuredImageDataUrl && input.featuredImageFileName) {
    if (!cloudinaryStorageEnabled()) {
      throw new Error('Blog image upload storage is not configured. Please check the Cloudinary credentials on Vercel.');
    }

    const uploadedImage = await uploadCloudinaryImageDataUrl({
      imageDataUrl: input.featuredImageDataUrl,
      imageFileName: input.featuredImageFileName,
      folder: 'peaceful-taste/blog',
    });

    if (!uploadedImage) {
      throw new Error('Blog image upload failed. Please retry, or check the Cloudinary configuration.');
    }

    featuredImage = uploadedImage;
  }

  const defaults = buildArticleDefaults({
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    content: input.content.trim(),
  });
  if (!featuredImage) {
    featuredImage = await resolveAutomaticArticleImage({
      title: input.title.trim(),
      excerpt: input.excerpt.trim(),
      content: input.content.trim(),
      category: input.category.trim() || defaults.category,
    });
  }

  const article: AdminArticle = {
    id: createId('article'),
    title: input.title.trim(),
    slug,
    excerpt: input.excerpt.trim(),
    content: input.content.trim(),
    category: input.category.trim() || defaults.category,
    tags: input.tags?.length ? input.tags : defaults.tags,
    featuredImage,
    imageAltText: input.imageAltText?.trim() || defaults.imageAltText,
    seoTitle: input.seoTitle?.trim() || defaults.seoTitle,
    metaDescription: input.metaDescription?.trim() || defaults.metaDescription,
    status: input.status,
    createdBy: input.actor.id,
    updatedBy: input.actor.id,
    createdAt: timestamp,
    updatedAt: timestamp,
    publishedAt: input.status === 'published' ? timestamp : undefined,
    scheduledFor,
  };

  await writeStore({
    ...store,
    articles: [article, ...store.articles],
  });

  await incrementAdminUserStats({ userId: input.actor.id, articlesCreated: 1 });

  await addAuditLog({
    actor: input.actor,
    action: 'article_created',
    entityType: 'article',
    entityId: article.id,
    summary: `${input.actor.name} created article "${article.title}".`,
    metadata: { status: article.status, slug: article.slug, scheduledFor: article.scheduledFor, hasFeaturedImage: Boolean(article.featuredImage) },
    request: input.request,
  });

  if (article.status === 'pending_review') {
    await addNotification({
      type: 'info',
      title: 'Article submitted',
      message: `${input.actor.name} submitted "${article.title}" for review.`,
    });
  }

  if (article.status === 'scheduled') {
    await addNotification({
      type: 'info',
      title: 'Article scheduled',
      message: `"${article.title}" will publish on ${new Date(article.scheduledFor || timestamp).toLocaleString('en-NG')}.`,
    });
  }

  return article;
}

export async function updateArticle(input: {
  articleId: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  tags?: string[];
  featuredImage?: string;
  featuredImageDataUrl?: string;
  featuredImageFileName?: string;
  imageAltText?: string;
  seoTitle?: string;
  metaDescription?: string;
  status: WorkflowStatus;
  scheduledFor?: string;
  actor: AdminActor;
  request?: { ipAddress?: string; userAgent?: string };
}) {
  const store = await getManagementStore();
  const article = store.articles.find((item) => item.id === input.articleId);
  if (!article) throw new Error('Article not found.');

  const timestamp = now();
  const scheduledFor = input.status === 'scheduled' ? requireFutureSchedule(input.scheduledFor) : undefined;
  let featuredImage = input.featuredImage?.trim() || article.featuredImage;

  if (input.featuredImageDataUrl && input.featuredImageFileName) {
    if (!cloudinaryStorageEnabled()) {
      throw new Error('Blog image upload storage is not configured. Please check the Cloudinary credentials on Vercel.');
    }

    const uploadedImage = await uploadCloudinaryImageDataUrl({
      imageDataUrl: input.featuredImageDataUrl,
      imageFileName: input.featuredImageFileName,
      folder: 'peaceful-taste/blog',
    });

    if (!uploadedImage) {
      throw new Error('Blog image upload failed. Please retry, or check the Cloudinary configuration.');
    }

    featuredImage = uploadedImage;
  }

  const defaults = buildArticleDefaults({
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    content: input.content.trim(),
  });

  if (!featuredImage) {
    featuredImage = await resolveAutomaticArticleImage({
      title: input.title.trim(),
      excerpt: input.excerpt.trim(),
      content: input.content.trim(),
      category: input.category.trim() || defaults.category,
    });
  }

  const updated: AdminArticle = {
    ...article,
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    content: input.content.trim(),
    category: input.category.trim() || defaults.category,
    tags: input.tags?.length ? input.tags : defaults.tags,
    featuredImage,
    imageAltText: input.imageAltText?.trim() || defaults.imageAltText,
    seoTitle: input.seoTitle?.trim() || defaults.seoTitle,
    metaDescription: input.metaDescription?.trim() || defaults.metaDescription,
    status: input.status,
    updatedBy: input.actor.id,
    updatedAt: timestamp,
    publishedAt: input.status === 'published' ? article.publishedAt || timestamp : article.publishedAt,
    scheduledFor,
    rejectionReason: input.status === 'rejected' ? article.rejectionReason : undefined,
  };

  await writeStore({
    ...store,
    articles: store.articles.map((item) => (item.id === input.articleId ? updated : item)),
  });

  await addAuditLog({
    actor: input.actor,
    action: 'article_updated',
    entityType: 'article',
    entityId: article.id,
    summary: `${input.actor.name} updated article "${updated.title}".`,
    metadata: {
      status: updated.status,
      slug: updated.slug,
      hasFeaturedImage: Boolean(updated.featuredImage),
    },
    request: input.request,
  });

  if (updated.status === 'pending_review') {
    await addNotification({
      type: 'info',
      title: 'Article updated for review',
      message: `${input.actor.name} updated "${updated.title}" and left it ready for approval.`,
    });
  }

  return updated;
}

export async function listArticles() {
  await publishDueScheduledArticles();
  const store = await getManagementStore();
  return store.articles.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function updateArticleStatus(input: {
  articleId: string;
  status: WorkflowStatus;
  scheduledFor?: string;
  rejectionReason?: string;
  actor: AdminActor;
  request?: { ipAddress?: string; userAgent?: string };
}) {
  const store = await getManagementStore();
  const article = store.articles.find((item) => item.id === input.articleId);
  if (!article) throw new Error('Article not found.');

  const timestamp = now();
  const scheduledFor = input.status === 'scheduled' ? requireFutureSchedule(input.scheduledFor) : undefined;
  const featuredImage =
    article.featuredImage ||
    (['published', 'scheduled'].includes(input.status)
      ? await resolveAutomaticArticleImage({
          title: article.title,
          excerpt: article.excerpt,
          content: article.content,
          category: article.category,
        })
      : article.featuredImage);
  const updated: AdminArticle = {
    ...article,
    status: input.status,
    featuredImage,
    updatedBy: input.actor.id,
    updatedAt: timestamp,
    approvedBy: ['approved', 'published'].includes(input.status) ? input.actor.id : article.approvedBy,
    approvedAt: ['approved', 'published'].includes(input.status) ? timestamp : article.approvedAt,
    rejectedBy: input.status === 'rejected' ? input.actor.id : article.rejectedBy,
    rejectedAt: input.status === 'rejected' ? timestamp : article.rejectedAt,
    rejectionReason: input.status === 'rejected' ? input.rejectionReason || 'Rejected after review.' : article.rejectionReason,
    publishedAt: input.status === 'published' ? timestamp : article.publishedAt,
    scheduledFor: input.status === 'scheduled' ? scheduledFor : article.scheduledFor,
  };

  await writeStore({
    ...store,
    articles: store.articles.map((item) => (item.id === input.articleId ? updated : item)),
  });

  await addAuditLog({
    actor: input.actor,
    action: input.status === 'rejected' ? 'article_rejected' : input.status === 'published' ? 'article_published' : 'article_approved',
    entityType: 'article',
    entityId: article.id,
    summary: `${input.actor.name} changed "${article.title}" to ${input.status}.`,
    metadata: { status: input.status, rejectionReason: input.rejectionReason, scheduledFor: updated.scheduledFor },
    request: input.request,
  });

  await addNotification({
    type: input.status === 'rejected' ? 'warning' : 'success',
    title: `Article ${input.status.replace('_', ' ')}`,
    message: `"${article.title}" is now ${input.status.replace('_', ' ')}.`,
  });

  return updated;
}
