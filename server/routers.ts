// @ts-nocheck
import { COOKIE_NAME } from '@shared/const';
import { PEACEFUL_TASTE_CONTACT } from '@shared/orderReceipt';
import {
  clearAdminSessionCookie,
  createAdminSessionToken,
  isValidAdminPassword,
  setAdminSessionCookie,
} from './_core/adminSession';
import { getSessionCookieOptions } from './_core/cookies';
import { systemRouter } from './_core/systemRouter';
import { adminSessionProcedure, publicProcedure, router } from './_core/trpc';
import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { notifyOwner } from './_core/notification';
import { addOrderToExcel, addInquiryToExcel, deleteOrdersFromExcel, getWorkbookSummary, initializeAllWorkbooks, updateOrderInExcel, updateOrderReceiptInExcel } from './excel-storage';
import { sendOrderConfirmationSMS } from './termii-sms';
import { generateOrderReceipt } from './pdf-receipt';
import { sendCustomerReceiptEmail, sendOwnerOrderEmail, sendOwnerPaymentProofEmail } from './email';
import {
  buildBusinessEmailUrl,
  buildBusinessWhatsAppUrl,
  buildReceiptText,
  formatNairaAmount,
  type OrderReceiptPayload,
} from '@shared/orderReceipt';
import fs from 'node:fs';
import crypto from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { uploadPrivateBlob } from './blob-storage';
import { initializeFlutterwaveCheckout, parseAndValidateFlutterwaveTxRef, verifyFlutterwaveTransaction } from './flutterwave';
import { finalizeVerifiedPaymentAtomically, transactionalPaymentFinalizationEnabled } from './transactional-payment-finalization';
import { assertPeacefulVerifiedPayment } from './payment-verification';
import { peacefulTasteCheckoutSubaccount } from './flutterwave-subaccount';
import { enforceRateLimit } from './_core/rateLimit';
import { createPendingCheckout, getPendingCheckout, updatePendingCheckout } from './pending-checkouts';
import {
  clearAllProductImages,
  clearProductImage,
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  getCatalog,
  updateProduct,
  updateProductWorkflow,
  updateSiteSettings,
} from './catalog-storage';
import {
  addAuditLog,
  createAdminUser,
  createArticle,
  getLegacySuperAdmin,
  listAdminUsers,
  listArticles,
  listAuditLogs,
  listNotifications,
  incrementAdminUserStats,
  setAdminUserStatus,
  updateAdminUser,
  updateArticle,
  updateArticleStatus,
  verifyManagedAdminLogin,
  type AdminActor,
  type AdminRole,
} from './admin-management-storage';
import { generateFoodArticleDraft } from './article-generator';
import { calculateOrderTax, findDeliveryLocation } from '@shared/delivery';

const imageUrlInputSchema = z
  .string()
  .optional()
  .refine((value) => {
    if (!value || value === '') return true;
    if (value.startsWith('data:image/')) return true;
    try {
      const url = new URL(value);
      return url.protocol === 'https:' || url.protocol === 'http:';
    } catch {
      return false;
    }
  }, 'Image must use a valid HTTP or HTTPS URL, or uploaded image data.');

function createOrderNumber() {
  return `ORD-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function dataUrlHasExpectedSignature(value: string) {
  const match = value.match(/^data:([^;]+);base64,([a-z0-9+/=\r\n]+)$/i);
  if (!match) return false;

  const [, mimeType, encoded] = match;
  const bytes = Buffer.from(encoded.slice(0, 40), 'base64');
  const ascii = bytes.toString('ascii');

  if (mimeType === 'image/png') {
    return bytes.length >= 8 && bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  }
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mimeType === 'image/webp') {
    return ascii.startsWith('RIFF') && ascii.slice(8, 12) === 'WEBP';
  }
  if (mimeType === 'application/pdf') {
    return ascii.startsWith('%PDF-');
  }

  return false;
}

const imageDataUrlSchema = z
  .string()
  .max(8_000_000)
  .refine(
    (value) => /^data:image\/(?:png|jpe?g|webp);base64,[a-z0-9+/=\r\n]+$/i.test(value),
    'Uploaded image must be a PNG, JPG, JPEG, or WebP data URL under 8MB.'
  )
  .refine(
    dataUrlHasExpectedSignature,
    'Uploaded image contents do not match the selected image format.'
  );

const receiptDataUrlSchema = z
  .string()
  .min(32)
  .max(8_000_000)
  .refine(
    (value) => /^data:(?:image\/png|image\/jpe?g|image\/webp|application\/pdf);base64,[a-z0-9+/=\r\n]+$/i.test(value),
    'Receipt upload must be a PNG, JPG, WebP, or PDF file under 8MB.'
  )
  .refine(
    dataUrlHasExpectedSignature,
    'Receipt contents do not match the selected file format.'
  );

const roleRank: Record<AdminRole, number> = {
  moderator: 1,
  content_manager: 2,
  admin: 3,
  super_admin: 4,
};

function requestMeta(ctx: { req: { ip?: string; headers: Record<string, string | string[] | undefined> } }) {
  const forwardedFor = ctx.req.headers['x-forwarded-for'];
  return {
    ipAddress: Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor?.split(',')[0]?.trim() || ctx.req.ip,
    userAgent: Array.isArray(ctx.req.headers['user-agent'])
      ? ctx.req.headers['user-agent'][0]
      : ctx.req.headers['user-agent'],
  };
}

function requireAdminActor(ctx: { adminUser: AdminActor | null }, minimumRole: AdminRole = 'moderator') {
  const actor = ctx.adminUser;
  if (!actor || roleRank[actor.role] < roleRank[minimumRole]) {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'You do not have permission to perform this action.' });
  }

  return actor;
}

function publishedByDefault(actor: AdminActor) {
  return roleRank[actor.role] >= roleRank.admin;
}

async function calculateAuthoritativeCheckout(input: {
  deliveryLocation: string;
  items: Array<{
    productId: string | number;
    quantity: number;
  }>;
}) {
  const deliveryLocation = findDeliveryLocation(input.deliveryLocation);
  if (!deliveryLocation) {
    throw new TRPCError({
      code: 'BAD_REQUEST',
      message: 'Please select a valid delivery location.',
    });
  }

  const catalog = await getCatalog();
  const productsById = new Map(catalog.products.map((product) => [String(product.id), product]));
  const items = input.items.map((requestedItem) => {
    const product = productsById.get(String(requestedItem.productId));
    const isPublished = !product?.workflowStatus || product.workflowStatus === 'published';
    const isAvailable =
      product &&
      product.isActive !== false &&
      product.stockStatus !== 'out_of_stock' &&
      isPublished;

    if (!isAvailable || !Number.isFinite(Number(product.price)) || Number(product.price) <= 0) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'One or more products are no longer available. Please refresh your cart.',
      });
    }

    return {
      productId: product.id,
      name: product.name,
      quantity: requestedItem.quantity,
      price: Number(product.price),
    };
  });

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const tax = calculateOrderTax(subtotal);
  const shippingCost = deliveryLocation.cost;

  return {
    deliveryLocation: deliveryLocation.name,
    items,
    subtotal,
    tax,
    shippingCost,
    totalAmount: subtotal + tax + shippingCost,
  };
}

const workflowStatusSchema = z.enum(['draft', 'pending_review', 'approved', 'published', 'rejected', 'out_of_stock']);
const stockStatusSchema = z.enum(['in_stock', 'low_stock', 'out_of_stock']);

function ensureReceiptDir() {
  const baseDir = process.env.VERCEL
    ? path.join(os.tmpdir(), 'peaceful-taste-data')
    : path.join(process.cwd(), 'data');
  const receiptDir = path.join(baseDir, 'receipts');
  if (!fs.existsSync(receiptDir)) {
    fs.mkdirSync(receiptDir, { recursive: true });
  }
  return receiptDir;
}

function saveDataUrlToFile(orderNumber: string, receiptName: string, receiptDataUrl: string) {
  const dataUrlMatch = receiptDataUrl.match(/^data:(.+?);base64,(.+)$/);

  if (!dataUrlMatch) {
    throw new Error('Receipt file must be uploaded as a valid data URL.');
  }

  const [, mimeType, base64Content] = dataUrlMatch;
  const extension = mimeType.includes('pdf')
    ? 'pdf'
    : mimeType.includes('png')
      ? 'png'
      : mimeType.includes('jpeg') || mimeType.includes('jpg')
        ? 'jpg'
        : 'bin';
  const safeName = receiptName.replace(/[^a-zA-Z0-9._-]/g, '-');
  const outputPath = path.join(ensureReceiptDir(), `${orderNumber}-${Date.now()}-${safeName}.${extension}`);

  fs.writeFileSync(outputPath, Buffer.from(base64Content, 'base64'));
  return outputPath;
}

async function persistReceipt(orderNumber: string, receiptName: string, receiptDataUrl: string) {
  const localPath = saveDataUrlToFile(orderNumber, receiptName, receiptDataUrl);
  const fileBuffer = fs.readFileSync(localPath);
  const mimeType = receiptDataUrl.match(/^data:(.+?);base64,/)?.[1] || 'application/octet-stream';
  const blobPathname = `receipts/${orderNumber}/${Date.now()}-${receiptName.replace(/[^a-zA-Z0-9._-]/g, '-')}`;
  const blob = await uploadPrivateBlob(blobPathname, fileBuffer, mimeType);

  return {
    localPath,
    storedLocation: blob?.pathname || localPath,
    storedUrl: blob?.url || null,
  };
}

async function createFinalizedOrderArtifacts(input: {
  customerEmail: string;
  customerName: string;
  customerPhone?: string;
  deliveryLocation: string;
  deliveryAddress: string;
  items: Array<{ productId: string | number; name: string; quantity: number; price: number }>;
  subtotal: number;
  tax: number;
  shippingCost: number;
  paymentMethod: 'flutterwave' | 'bank_transfer';
  status: string;
  paymentStatus: string;
  notes?: string;
  receiptUrl?: string;
}) {
  const totalAmount = input.subtotal + input.tax + input.shippingCost;
  const orderNumber = createOrderNumber();
  const createdAt = new Date().toISOString();
  const receiptPayload: OrderReceiptPayload = {
    orderNumber,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerPhone: input.customerPhone,
    deliveryLocation: input.deliveryLocation,
    deliveryAddress: input.deliveryAddress,
    createdAt,
    items: input.items,
    subtotal: input.subtotal,
    tax: input.tax,
    shippingCost: input.shippingCost,
    totalAmount,
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
  };

  const receiptBuffer = await generateOrderReceipt(receiptPayload);
  const receiptBase64 = receiptBuffer.toString('base64');
  const receiptText = buildReceiptText(receiptPayload);
  const businessWhatsAppUrl = buildBusinessWhatsAppUrl(receiptPayload);
  const businessEmailUrl = buildBusinessEmailUrl(receiptPayload);

  await initializeAllWorkbooks();
  await addOrderToExcel({
    orderNumber,
    createdAt,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    customerPhone: input.customerPhone,
    deliveryLocation: input.deliveryLocation,
    deliveryAddress: input.deliveryAddress,
    items: input.items,
    subtotal: input.subtotal,
    tax: input.tax,
    shippingCost: input.shippingCost,
    totalAmount,
    paymentMethod: input.paymentMethod,
    status: input.status,
    receiptUrl: input.receiptUrl,
    notes: input.notes,
  });

  await notifyOwner({
    title: `New Paid Order: ${orderNumber}`,
    content: `Customer: ${input.customerName} (${input.customerEmail})\nPhone: ${input.customerPhone || 'N/A'}\nDelivery: ${input.deliveryLocation}\nAddress: ${input.deliveryAddress}\nTotal: ${formatNairaAmount(totalAmount)}\nPayment Method: ${input.paymentMethod}\n\nItems:\n${input.items.map((i) => `- ${i.name} x${i.quantity} @ ${formatNairaAmount(i.price)}`).join('\n')}`,
  });

  sendOwnerOrderEmail(receiptPayload, receiptBase64).catch((error) =>
    console.warn('[Email] Failed to send owner order email:', error)
  );
  sendCustomerReceiptEmail(receiptPayload, receiptBase64).catch((error) =>
    console.warn('[Email] Failed to send customer receipt email:', error)
  );

  if (input.customerPhone) {
    sendOrderConfirmationSMS(input.customerPhone, orderNumber, totalAmount).catch((err) =>
      console.error('[SMS] Failed to send order confirmation:', err)
    );
  }

  return {
    success: true,
    orderNumber,
    totalAmount,
    receipt: {
      fileName: `receipt-${orderNumber}.pdf`,
      pdfBase64: receiptBase64,
      receiptText,
      businessWhatsAppUrl,
      businessEmailUrl,
      payload: receiptPayload,
    },
  };
}

async function waitForPendingCheckoutRecord(checkoutReference: string) {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const pending = await getPendingCheckout(checkoutReference);
    if (pending) {
      return pending;
    }

    await new Promise((resolve) => setTimeout(resolve, 400));
  }

  return null;
}

export const appRouter = router({
  system: systemRouter,
  catalog: router({
    getCatalog: publicProcedure.query(async ({ ctx }) => {
      const catalog = await getCatalog();
      if (ctx.isAdminSession) {
        return catalog;
      }

      const products = catalog.products.filter((product) => {
        const isPublished = !product.workflowStatus || product.workflowStatus === 'published';
        return product.isActive !== false && isPublished;
      });
      const publicProductIds = new Set(products.map((product) => product.id));
      const featuredStoryProductId = publicProductIds.has(catalog.settings.featuredStoryProductId)
        ? catalog.settings.featuredStoryProductId
        : products[0]?.id || '';

      return {
        ...catalog,
        products,
        settings: {
          ...catalog.settings,
          featuredStoryProductId,
          flashDealProductIds: catalog.settings.flashDealProductIds.filter((productId) =>
            publicProductIds.has(productId)
          ),
        },
      };
    }),

    createCategory: adminSessionProcedure
      .input(z.object({
        name: z.string().min(2).max(80),
        description: z.string().min(4).max(180),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          const actor = requireAdminActor(ctx, 'admin');
          const result = await createCategory(input);
          await addAuditLog({
            actor,
            action: 'category_created',
            entityType: 'category',
            entityId: result.category.id,
            summary: `${actor.name} created category "${result.category.name}".`,
            request: requestMeta(ctx),
          });
          return result;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to create category',
          });
        }
      }),

    deleteCategory: adminSessionProcedure
      .input(z.object({ categoryId: z.string().min(1) }))
      .mutation(async ({ ctx, input }) => {
        try {
          const actor = requireAdminActor(ctx, 'admin');
          const result = await deleteCategory(input.categoryId);
          await addAuditLog({
            actor,
            action: 'category_deleted',
            entityType: 'category',
            entityId: input.categoryId,
            summary: `${actor.name} deleted category ${input.categoryId}.`,
            request: requestMeta(ctx),
          });
          return result;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to delete category',
          });
        }
      }),

    createProduct: adminSessionProcedure
      .input(z.object({
        name: z.string().min(2).max(120),
        categoryId: z.string().min(1).max(60),
        price: z.number().positive().max(1000000),
        imageUrl: imageUrlInputSchema,
        imageDataUrl: imageDataUrlSchema.optional(),
        imageFileName: z.string().optional(),
        description: z.string().min(8).max(500),
        size: z.string().max(60).optional().or(z.literal('')),
        isBestSeller: z.boolean().optional(),
        isNew: z.boolean().optional(),
        isActive: z.boolean().optional(),
        slug: z.string().max(120).optional(),
        seoTitle: z.string().max(160).optional(),
        metaDescription: z.string().max(220).optional(),
        ingredients: z.string().max(1200).optional(),
        deliveryNotes: z.string().max(500).optional(),
        imageAltText: z.string().max(160).optional(),
        whatsappCta: z.string().max(220).optional(),
        relatedProductIds: z.array(z.string().min(1).max(120)).max(8).optional(),
        stockStatus: stockStatusSchema.optional(),
        workflowStatus: workflowStatusSchema.optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          const actor = requireAdminActor(ctx, 'moderator');
          const shouldPublish = publishedByDefault(actor) && input.workflowStatus !== 'draft' && input.workflowStatus !== 'pending_review';
          const result = await createProduct({
            ...input,
            isActive: shouldPublish ? input.isActive : false,
            workflowStatus: shouldPublish ? input.workflowStatus ?? 'published' : input.workflowStatus ?? 'pending_review',
            createdBy: actor.id,
            submittedBy: actor.id,
          });
          await addAuditLog({
            actor,
            action: 'product_created',
            entityType: 'product',
            entityId: result.product.id,
            summary: `${actor.name} created product "${result.product.name}" (${result.product.workflowStatus}).`,
            metadata: { price: result.product.price, categoryId: result.product.categoryId },
            request: requestMeta(ctx),
          });
          if (input.imageDataUrl || input.imageUrl) {
            await addAuditLog({
              actor,
              action: 'image_uploaded',
              entityType: 'product',
              entityId: result.product.id,
              summary: `${actor.name} uploaded an image for "${result.product.name}".`,
              request: requestMeta(ctx),
            });
          }
          await incrementAdminUserStats({ userId: actor.id, productsAdded: 1 });
          return result;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to create product',
          });
        }
      }),

    updateProduct: adminSessionProcedure
      .input(z.object({
        productId: z.string().min(1).max(120),
        name: z.string().min(2).max(120),
        categoryId: z.string().min(1).max(60),
        price: z.number().positive().max(1000000),
        clearImage: z.boolean().optional(),
        imageUrl: imageUrlInputSchema,
        imageDataUrl: imageDataUrlSchema.optional(),
        imageFileName: z.string().optional(),
        description: z.string().min(8).max(500),
        size: z.string().max(60).optional().or(z.literal('')),
        isBestSeller: z.boolean().optional(),
        isNew: z.boolean().optional(),
        isActive: z.boolean().optional(),
        slug: z.string().max(120).optional(),
        seoTitle: z.string().max(160).optional(),
        metaDescription: z.string().max(220).optional(),
        ingredients: z.string().max(1200).optional(),
        deliveryNotes: z.string().max(500).optional(),
        imageAltText: z.string().max(160).optional(),
        whatsappCta: z.string().max(220).optional(),
        relatedProductIds: z.array(z.string().min(1).max(120)).max(8).optional(),
        stockStatus: stockStatusSchema.optional(),
        workflowStatus: workflowStatusSchema.optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          const actor = requireAdminActor(ctx, 'moderator');
          const shouldPublish = publishedByDefault(actor) && input.workflowStatus !== 'pending_review';
          const result = await updateProduct({
            ...input,
            isActive: shouldPublish ? input.isActive : false,
            workflowStatus: shouldPublish ? input.workflowStatus ?? 'published' : input.workflowStatus ?? 'pending_review',
            updatedBy: actor.id,
            submittedBy: actor.id,
          });
          await addAuditLog({
            actor,
            action: 'product_updated',
            entityType: 'product',
            entityId: result.product.id,
            summary: `${actor.name} updated product "${result.product.name}" (${result.product.workflowStatus}).`,
            metadata: { price: result.product.price, stockStatus: result.product.stockStatus },
            request: requestMeta(ctx),
          });
          if (input.imageDataUrl || input.imageUrl || input.clearImage) {
            await addAuditLog({
              actor,
              action: 'image_uploaded',
              entityType: 'product',
              entityId: result.product.id,
              summary: `${actor.name} changed image for "${result.product.name}".`,
              request: requestMeta(ctx),
            });
          }
          return result;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update product',
          });
        }
      }),

    clearProductImage: adminSessionProcedure
      .input(z.object({ productId: z.string().min(1).max(120) }))
      .mutation(async ({ input }) => {
        try {
          return await clearProductImage(input.productId);
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to clear product image',
          });
        }
      }),

    deleteProduct: adminSessionProcedure
      .input(z.object({ productId: z.string().min(1) }))
      .mutation(async ({ ctx, input }) => {
        try {
          const actor = requireAdminActor(ctx, 'admin');
          const result = await deleteProduct(input.productId);
          await addAuditLog({
            actor,
            action: 'product_deleted',
            entityType: 'product',
            entityId: input.productId,
            summary: `${actor.name} deleted product ${input.productId}.`,
            request: requestMeta(ctx),
          });
          return result;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to delete product',
          });
        }
      }),

    clearAllProductImages: adminSessionProcedure
      .mutation(async () => {
        try {
          return await clearAllProductImages();
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to clear product images',
          });
        }
      }),

    updateSiteSettings: adminSessionProcedure
      .input(z.object({
        featuredStoryProductId: z.string().min(1).max(120),
        flashDealProductIds: z.array(z.string().min(1).max(120)).min(1).max(6),
        announcementText: z.string().trim().min(20).max(280),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          const actor = requireAdminActor(ctx, 'admin');
          const result = await updateSiteSettings(input);
          await addAuditLog({
            actor,
            action: 'site_settings_updated',
            entityType: 'settings',
            summary: `${actor.name} updated the public announcement and homepage merchandising.`,
            metadata: input,
            request: requestMeta(ctx),
          });
          return result;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update site settings',
          });
        }
      }),

    updateProductWorkflow: adminSessionProcedure
      .input(z.object({
        productId: z.string().min(1).max(120),
        workflowStatus: workflowStatusSchema,
        rejectionReason: z.string().max(500).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          const actor = requireAdminActor(ctx, 'admin');
          const approved = ['approved', 'published'].includes(input.workflowStatus);
          const product = await updateProductWorkflow({
            productId: input.productId,
            workflowStatus: input.workflowStatus,
            isActive: input.workflowStatus === 'published' || input.workflowStatus === 'approved',
            approvedBy: approved ? actor.id : undefined,
            rejectedBy: input.workflowStatus === 'rejected' ? actor.id : undefined,
            rejectionReason: input.rejectionReason,
          });
          await addAuditLog({
            actor,
            action: input.workflowStatus === 'rejected' ? 'product_rejected' : 'product_approved',
            entityType: 'product',
            entityId: input.productId,
            summary: `${actor.name} changed product ${product?.name || input.productId} to ${input.workflowStatus}.`,
            metadata: { rejectionReason: input.rejectionReason },
            request: requestMeta(ctx),
          });
          return product;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to update product workflow',
          });
        }
      }),
  }),

  auth: router({
    me: publicProcedure.query((opts) => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  admin: router({
    status: publicProcedure.query(({ ctx }) => ({
      isAuthenticated: ctx.isAdminSession,
      user: ctx.adminUser,
    })),

    login: publicProcedure
      .input(z.object({
        email: z.string().email().max(255).optional().or(z.literal('')),
        password: z.string().min(1).max(200),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          enforceRateLimit(ctx.req, 'admin-login', 8, 1000 * 60 * 10);
        } catch (error) {
          throw new TRPCError({
            code: 'TOO_MANY_REQUESTS',
            message: error instanceof Error ? error.message : 'Too many login attempts',
          });
        }

        const managedUser = await verifyManagedAdminLogin({
          email: input.email || undefined,
          password: input.password,
        });
        const legacySuperAdmin = !input.email && isValidAdminPassword(input.password)
          ? await getLegacySuperAdmin()
          : null;
        const adminUser = managedUser || legacySuperAdmin;

        if (!adminUser) {
          await addAuditLog({
            actor: {
              id: 'anonymous',
              name: 'Unknown admin login',
              email: input.email || 'password-only-login',
              role: 'moderator',
            },
            action: 'failed_login',
            entityType: 'security',
            summary: `Failed admin login attempt for ${input.email || 'password-only login'}.`,
            request: requestMeta(ctx),
          }).catch(() => undefined);
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Invalid admin password',
          });
        }

        setAdminSessionCookie(ctx.res, createAdminSessionToken({
          userId: adminUser.id,
          email: adminUser.email,
          name: adminUser.name,
          role: adminUser.role,
        }));

        await addAuditLog({
          actor: {
            id: adminUser.id,
            name: adminUser.name,
            email: adminUser.email,
            role: adminUser.role,
          },
          action: 'login',
          entityType: 'auth',
          summary: `${adminUser.name} logged in.`,
          request: requestMeta(ctx),
        });

        return { success: true, user: adminUser } as const;
      }),

    logout: publicProcedure.mutation(async ({ ctx }) => {
      if (ctx.adminUser) {
        await addAuditLog({
          actor: ctx.adminUser,
          action: 'logout',
          entityType: 'auth',
          summary: `${ctx.adminUser.name} logged out.`,
          request: requestMeta(ctx),
        }).catch(() => undefined);
      }
      clearAdminSessionCookie(ctx.res);
      return { success: true } as const;
    }),

    users: adminSessionProcedure.query(async ({ ctx }) => {
      requireAdminActor(ctx, 'admin');
      return listAdminUsers();
    }),

    createUser: adminSessionProcedure
      .input(z.object({
        name: z.string().min(2).max(120),
        email: z.string().email().max(255),
        role: z.enum(['admin', 'moderator', 'content_manager']),
        password: z.string().min(12).max(120),
      }))
      .mutation(async ({ ctx, input }) => {
        const actor = requireAdminActor(ctx, 'admin');
        return createAdminUser({ ...input, actor, request: requestMeta(ctx) });
      }),

    updateUser: adminSessionProcedure
      .input(z.object({
        userId: z.string().min(1).max(120),
        name: z.string().min(2).max(120),
        email: z.string().email().max(255),
        role: z.enum(['super_admin', 'admin', 'moderator', 'content_manager']),
        password: z.string().min(12).max(120).optional().or(z.literal('')),
      }))
      .mutation(async ({ ctx, input }) => {
        const actor = requireAdminActor(ctx, 'admin');
        return updateAdminUser({
          ...input,
          password: input.password || undefined,
          actor,
          request: requestMeta(ctx),
        });
      }),

    setUserStatus: adminSessionProcedure
      .input(z.object({
        userId: z.string().min(1).max(120),
        status: z.enum(['active', 'suspended', 'deleted']),
      }))
      .mutation(async ({ ctx, input }) => {
        const actor = requireAdminActor(ctx, 'admin');
        return setAdminUserStatus({ ...input, actor, request: requestMeta(ctx) });
      }),

    auditLogs: adminSessionProcedure
      .input(z.object({
        search: z.string().max(120).optional(),
        action: z.string().max(80).optional(),
        actorId: z.string().max(120).optional(),
      }).optional())
      .query(async ({ ctx, input }) => {
        requireAdminActor(ctx, 'admin');
        return listAuditLogs(input);
      }),

    notifications: adminSessionProcedure.query(async ({ ctx }) => {
      requireAdminActor(ctx, 'moderator');
      return listNotifications();
    }),

    articles: adminSessionProcedure.query(async ({ ctx }) => {
      requireAdminActor(ctx, 'moderator');
      return listArticles();
    }),

    createArticle: adminSessionProcedure
      .input(z.object({
        title: z.string().min(4).max(160),
        excerpt: z.string().min(10).max(300),
        content: z.string().min(40).max(12000),
        category: z.string().min(2).max(80),
        tags: z.array(z.string().min(2).max(40)).max(8).optional(),
        featuredImage: imageUrlInputSchema,
        featuredImageDataUrl: imageDataUrlSchema.optional(),
        featuredImageFileName: z.string().max(180).optional(),
        imageAltText: z.string().max(160).optional(),
        seoTitle: z.string().max(160).optional(),
        metaDescription: z.string().max(220).optional(),
        status: z.enum(['draft', 'pending_review', 'approved', 'published', 'scheduled', 'rejected']).default('pending_review'),
        scheduledFor: z.string().max(80).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const actor = requireAdminActor(ctx, 'moderator');
        const canPublish = publishedByDefault(actor);
        return createArticle({
          ...input,
          status: canPublish ? input.status : input.status === 'draft' ? 'draft' : 'pending_review',
          scheduledFor: canPublish ? input.scheduledFor : undefined,
          actor,
          request: requestMeta(ctx),
        });
      }),

    updateArticle: adminSessionProcedure
      .input(z.object({
        articleId: z.string().min(1).max(120),
        title: z.string().min(4).max(160),
        excerpt: z.string().min(10).max(300),
        content: z.string().min(40).max(12000),
        category: z.string().min(2).max(80),
        tags: z.array(z.string().min(2).max(40)).max(8).optional(),
        featuredImage: imageUrlInputSchema,
        featuredImageDataUrl: imageDataUrlSchema.optional(),
        featuredImageFileName: z.string().max(180).optional(),
        imageAltText: z.string().max(160).optional(),
        seoTitle: z.string().max(160).optional(),
        metaDescription: z.string().max(220).optional(),
        status: z.enum(['draft', 'pending_review', 'approved', 'published', 'scheduled', 'rejected']),
        scheduledFor: z.string().max(80).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const actor = requireAdminActor(ctx, 'moderator');
        const canPublish = publishedByDefault(actor);
        const safeStatus = canPublish
          ? input.status
          : input.status === 'draft'
            ? 'draft'
            : 'pending_review';

        return updateArticle({
          ...input,
          status: safeStatus,
          scheduledFor: canPublish ? input.scheduledFor : undefined,
          actor,
          request: requestMeta(ctx),
        });
      }),

    generateArticleDraft: adminSessionProcedure
      .input(z.object({
        topic: z.string().trim().max(180).optional(),
        status: z.enum(['draft', 'pending_review']).default('pending_review'),
      }).optional())
      .mutation(async ({ ctx, input }) => {
        const actor = requireAdminActor(ctx, 'moderator');
        try {
          enforceRateLimit(ctx.req, 'ai-article-draft', 4, 1000 * 60 * 60);
          const generated = await generateFoodArticleDraft({ topic: input?.topic });
          const article = await createArticle({
            title: generated.title,
            excerpt: generated.excerpt,
            content: generated.content,
            category: generated.category,
            tags: generated.tags,
            featuredImage: generated.featuredImage,
            imageAltText: generated.imageAltText,
            seoTitle: generated.seoTitle,
            metaDescription: generated.metaDescription,
            status: input?.status || 'pending_review',
            actor,
            request: requestMeta(ctx),
          });

          await addAuditLog({
            actor,
            action: 'article_created',
            entityType: 'article',
            entityId: article.id,
            summary: `${actor.name} generated Groq article draft "${article.title}".`,
            metadata: { topic: input?.topic || 'daily topic', provider: 'groq' },
            request: requestMeta(ctx),
          });

          return article;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to generate article draft',
          });
        }
      }),

    updateArticleStatus: adminSessionProcedure
      .input(z.object({
        articleId: z.string().min(1).max(120),
        status: z.enum(['draft', 'pending_review', 'approved', 'published', 'scheduled', 'rejected']),
        scheduledFor: z.string().max(80).optional(),
        rejectionReason: z.string().max(500).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const actor = requireAdminActor(ctx, 'admin');
        return updateArticleStatus({ ...input, actor, request: requestMeta(ctx) });
      }),

    deleteOrderRecords: adminSessionProcedure
      .input(
        z.object({
          orderNumbers: z.array(z.string().regex(/^ORD-\d+-[a-z0-9]{5}$/)).min(1).max(50),
        })
      )
      .mutation(async ({ input }) => {
        try {
          const result = await deleteOrdersFromExcel(input.orderNumbers);
          return {
            success: true,
            removedCount: result.removedCount,
            removedOrderNumbers: result.removedOrderNumbers,
          } as const;
        } catch (error) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to delete order records',
          });
        }
      }),
  }),

  blog: router({
    listPublished: publicProcedure.query(async () => {
      const articles = await listArticles();
      return articles
        .filter((article) => article.status === 'published')
        .map((article) => ({
          id: article.id,
          title: article.title,
          slug: article.slug,
          excerpt: article.excerpt,
          category: article.category,
          tags: article.tags,
          featuredImage: article.featuredImage,
          imageAltText: article.imageAltText,
          seoTitle: article.seoTitle,
          metaDescription: article.metaDescription,
          publishedAt: article.publishedAt || article.updatedAt,
          updatedAt: article.updatedAt,
        }));
    }),

    getPublishedBySlug: publicProcedure
      .input(z.object({ slug: z.string().min(1).max(120) }))
      .query(async ({ input }) => {
        const articles = await listArticles();
        const article = articles.find((item) => item.slug === input.slug && item.status === 'published');
        if (!article) {
          throw new TRPCError({ code: 'NOT_FOUND', message: 'Article not found' });
        }
        return {
          id: article.id,
          title: article.title,
          slug: article.slug,
          excerpt: article.excerpt,
          content: article.content,
          category: article.category,
          tags: article.tags,
          featuredImage: article.featuredImage,
          imageAltText: article.imageAltText,
          seoTitle: article.seoTitle,
          metaDescription: article.metaDescription,
          publishedAt: article.publishedAt || article.updatedAt,
          updatedAt: article.updatedAt,
        };
      }),
  }),

  orders: router({
    createPendingCheckout: publicProcedure
      .input(z.object({
        customerEmail: z.string().email().max(255),
        customerName: z.string().min(1).max(100),
        customerPhone: z.string().regex(/^[0-9+\-() ]{10,20}$/).optional(),
        deliveryLocation: z.string().min(1).max(100),
        deliveryAddress: z.string().min(8).max(300),
        items: z.array(z.object({
          productId: z.union([z.number().positive(), z.string().min(1).max(120)]),
          name: z.string().min(1).max(200),
          quantity: z.number().int().positive().max(1000),
          price: z.number().positive().max(1000000),
        })).min(1).max(100),
        subtotal: z.number().positive(),
        tax: z.number().nonnegative(),
        shippingCost: z.number().nonnegative(),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          enforceRateLimit(ctx.req, 'create-pending-checkout', 12, 1000 * 60 * 15);

          const pricing = await calculateAuthoritativeCheckout({
            deliveryLocation: input.deliveryLocation,
            items: input.items,
          });

          const checkout = await createPendingCheckout({
            customerEmail: input.customerEmail,
            customerName: input.customerName,
            customerPhone: input.customerPhone,
            deliveryLocation: pricing.deliveryLocation,
            deliveryAddress: input.deliveryAddress,
            items: pricing.items,
            subtotal: pricing.subtotal,
            tax: pricing.tax,
            shippingCost: pricing.shippingCost,
            totalAmount: pricing.totalAmount,
          });

          return {
            success: true,
            checkoutReference: checkout.checkoutReference,
            totalAmount: checkout.totalAmount,
            subtotal: checkout.subtotal,
            tax: checkout.tax,
            shippingCost: checkout.shippingCost,
            deliveryLocation: checkout.deliveryLocation,
            deliveryAddress: checkout.deliveryAddress,
            items: checkout.items,
            customerName: checkout.customerName,
            customerEmail: checkout.customerEmail,
            customerPhone: checkout.customerPhone,
          };
        } catch (error) {
          console.error('Pending checkout creation error:', error);
          if (error instanceof TRPCError) throw error;
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to start checkout',
          });
        }
      }),

    initializeFlutterwaveCheckout: publicProcedure
      .input(z.object({
        checkoutReference: z.string().regex(/^CHK-\d+-[A-Z0-9]{6}$/).max(60),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          enforceRateLimit(ctx.req, 'flutterwave-init', 10, 1000 * 60 * 15);
          const pending = await waitForPendingCheckoutRecord(input.checkoutReference);
          if (!pending) {
            throw new Error('Checkout reference not found.');
          }

          const requestOrigin = ctx.req.headers.origin || `${ctx.req.protocol}://${ctx.req.get('host')}`;
          const checkout = await initializeFlutterwaveCheckout({
            requestOrigin,
            checkoutReference: pending.checkoutReference,
            amount: pending.totalAmount,
            customerName: pending.customerName,
            customerEmail: pending.customerEmail,
            customerPhone: pending.customerPhone,
          });

          await updatePendingCheckout(input.checkoutReference, {
            paymentMethod: 'flutterwave',
            status: 'flutterwave_initialized',
            notes: 'Flutterwave checkout initialized.',
          });

          return {
            success: true,
            checkoutUrl: checkout.checkoutUrl,
            txRef: checkout.txRef,
          };
        } catch (error) {
          console.error('Flutterwave checkout initialization error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to initialize Flutterwave checkout',
          });
        }
      }),

    verifyFlutterwavePayment: publicProcedure
      .input(z.object({
        transactionId: z.string().min(1).max(120),
        txRef: z.string().min(10).max(300),
        status: z.string().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          const reference = parseAndValidateFlutterwaveTxRef(input.txRef);
          enforceRateLimit(
            ctx.req,
            'flutterwave-verify',
            8,
            1000 * 60 * 10,
            `${reference.checkoutReference}:${input.transactionId}`
          );
          const pending = await waitForPendingCheckoutRecord(reference.checkoutReference);
          if (!pending) {
            throw new Error('Checkout reference not found.');
          }

          if (String(input.status || '').toLowerCase() === 'cancelled') {
            return {
              success: false,
              status: 'cancelled' as const,
              message: 'You cancelled the Flutterwave payment before it completed.',
            };
          }

          const verified = await verifyFlutterwaveTransaction(input.transactionId);
          assertPeacefulVerifiedPayment({ transactionId: input.transactionId, txRef: input.txRef, amount: Number(pending.totalAmount), customerEmail: pending.customerEmail, expectedSubaccountId: peacefulTasteCheckoutSubaccount(), verified });
          if (transactionalPaymentFinalizationEnabled()) {
            const finalization = await finalizeVerifiedPaymentAtomically({
              pending, txRef: input.txRef, providerTransactionId: input.transactionId,
              verified, expectedSubaccountId: peacefulTasteCheckoutSubaccount(),
            });
            await updatePendingCheckout(reference.checkoutReference, {
              paymentMethod: 'flutterwave', status: 'completed', orderNumber: finalization.orderNumber,
              notes: `Flutterwave payment verified. Transaction ${verified.id}.`,
            });
            return {
              success: true, status: 'successful' as const,
              message: 'Flutterwave payment verified and fulfillment queued.',
              orderNumber: finalization.orderNumber,
            };
          }

          if (pending.orderNumber) {
            return { success: true, status: 'successful' as const, message: 'Flutterwave payment was already verified.', orderNumber: pending.orderNumber };
          }

          const verifiedStatus = String(verified.status || '').toLowerCase();
          const verifiedTxRef = String(verified.tx_ref || '');
          const verifiedAmount = Number(verified.charged_amount || verified.amount || 0);
          const amountMatches = verifiedAmount >= Number(pending.totalAmount);
          const referenceMatches = verifiedTxRef === input.txRef;
          const currencyMatches = String(verified.currency || '').toUpperCase() === 'NGN';

          if (!referenceMatches || !amountMatches || !currencyMatches || verifiedStatus !== 'successful') {
            await updatePendingCheckout(reference.checkoutReference, {
              paymentMethod: 'flutterwave',
              status: 'cancelled',
              notes: `Flutterwave verification failed for transaction ${input.transactionId}. Verified status: ${verifiedStatus || 'unknown'}, tx_ref match: ${referenceMatches}, amount: ${verifiedAmount}, currency: ${String(verified.currency || 'unknown')}.`,
            });

            return {
              success: false,
              status: 'failed' as const,
              message: 'We could not confirm this Flutterwave payment.',
            };
          }

          const finalizedOrder = await createFinalizedOrderArtifacts({
            customerEmail: pending.customerEmail,
            customerName: pending.customerName,
            customerPhone: pending.customerPhone,
            deliveryLocation: pending.deliveryLocation,
            deliveryAddress: pending.deliveryAddress,
            items: pending.items,
            subtotal: pending.subtotal,
            tax: pending.tax,
            shippingCost: pending.shippingCost,
            paymentMethod: 'flutterwave',
            status: 'payment_verified',
            paymentStatus: 'Payment verified successfully',
            notes: `Flutterwave payment verified. Transaction ${verified.id}.`,
          });

          await updatePendingCheckout(reference.checkoutReference, {
            paymentMethod: 'flutterwave',
            status: 'completed',
            orderNumber: finalizedOrder.orderNumber,
            notes: `Flutterwave payment verified. Transaction ${verified.id}.`,
          });

          await notifyOwner({
            title: `Flutterwave Payment Verified: ${finalizedOrder.orderNumber}`,
            content: `Order ${finalizedOrder.orderNumber} was verified successfully via Flutterwave.\nTransaction ID: ${verified.id}\nAmount: ${formatNairaAmount(Number(verified.amount))}\nCustomer: ${pending.customerName} (${pending.customerEmail})`,
          });

          return {
            success: true,
            status: 'successful' as const,
            message: 'Flutterwave payment verified successfully.',
            orderNumber: finalizedOrder.orderNumber,
            receipt: finalizedOrder.receipt,
            payment: {
              transactionId: String(verified.id),
              txRef: verifiedTxRef,
              amount: verifiedAmount,
              currency: verified.currency,
              customerName: verified.customer?.name || pending.customerName,
              customerEmail: verified.customer?.email || pending.customerEmail,
              customerPhone: verified.customer?.phone_number || pending.customerPhone || '',
              paidAt: verified.created_at || '',
            },
          };
        } catch (error) {
          console.error('Flutterwave payment verification error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to verify Flutterwave payment',
          });
        }
      }),

    uploadReceipt: publicProcedure
      .input(z.object({
        orderNumber: z.string().regex(/^ORD-\d+-[a-z0-9]{5}$/).max(50).optional(),
        checkoutReference: z.string().regex(/^CHK-\d+-[A-Z0-9]{6}$/).max(60).optional(),
        receiptName: z.string().min(1).max(255),
        receiptDataUrl: receiptDataUrlSchema,
        paymentMethod: z.enum(['bank_transfer', 'flutterwave']).default('bank_transfer'),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          enforceRateLimit(ctx.req, 'upload-receipt', 12, 1000 * 60 * 15);
          const receiptKey = input.orderNumber || input.checkoutReference;
          if (!receiptKey) {
            throw new Error('Order number or checkout reference is required.');
          }

          const persistedReceipt = await persistReceipt(receiptKey, input.receiptName, input.receiptDataUrl);

          if (input.orderNumber) {
            const workbookUpdated = await updateOrderReceiptInExcel(
              input.orderNumber,
              persistedReceipt.storedLocation,
              'receipt_uploaded',
              {
                paymentMethod: input.paymentMethod,
                notes: `Payment proof uploaded via ${input.paymentMethod === 'flutterwave' ? 'Flutterwave' : 'bank transfer'}.`,
              }
            );

            await notifyOwner({
              title: `Payment Receipt: ${input.orderNumber}`,
              content: `Order ${input.orderNumber} receipt uploaded.\nPayment method: ${input.paymentMethod}\nStored at: ${persistedReceipt.storedLocation}\nWorkbook updated: ${workbookUpdated ? 'yes' : 'no'}`,
            });

            sendOwnerPaymentProofEmail(
              `${input.orderNumber} (${input.paymentMethod === 'flutterwave' ? 'Flutterwave' : 'Bank Transfer'})`,
              persistedReceipt.storedLocation
            ).catch((error) =>
              console.warn('[Email] Failed to send payment proof email:', error)
            );

            return {
              success: true,
              message: 'Receipt uploaded successfully',
              savedReceiptPath: persistedReceipt.storedLocation,
              savedReceiptUrl: persistedReceipt.storedUrl,
              workbookUpdated,
            };
          }

          const pending = await waitForPendingCheckoutRecord(input.checkoutReference!);
          if (!pending) {
            throw new Error('Checkout reference not found.');
          }

          if (pending.orderNumber) {
            return {
              success: true,
              message: 'Receipt already uploaded and order already created.',
              savedReceiptPath: persistedReceipt.storedLocation,
              savedReceiptUrl: persistedReceipt.storedUrl,
              workbookUpdated: true,
              orderNumber: pending.orderNumber,
            };
          }

          const finalizedOrder = await createFinalizedOrderArtifacts({
            customerEmail: pending.customerEmail,
            customerName: pending.customerName,
            customerPhone: pending.customerPhone,
            deliveryLocation: pending.deliveryLocation,
            deliveryAddress: pending.deliveryAddress,
            items: pending.items,
            subtotal: pending.subtotal,
            tax: pending.tax,
            shippingCost: pending.shippingCost,
            paymentMethod: 'bank_transfer',
            status: 'receipt_uploaded',
            paymentStatus: 'Payment proof uploaded',
            notes: 'Bank transfer proof uploaded by customer.',
            receiptUrl: persistedReceipt.storedLocation,
          });

          await updatePendingCheckout(input.checkoutReference!, {
            paymentMethod: 'bank_transfer',
            status: 'bank_transfer_submitted',
            orderNumber: finalizedOrder.orderNumber,
            receiptUrl: persistedReceipt.storedLocation,
            notes: 'Bank transfer proof uploaded by customer.',
          });

          await notifyOwner({
            title: `Bank Transfer Receipt: ${finalizedOrder.orderNumber}`,
            content: `Checkout ${input.checkoutReference} created order ${finalizedOrder.orderNumber} after bank transfer proof upload.\nStored at: ${persistedReceipt.storedLocation}`,
          });

          sendOwnerPaymentProofEmail(
            `${finalizedOrder.orderNumber} (Bank Transfer)`,
            persistedReceipt.storedLocation
          ).catch((error) =>
            console.warn('[Email] Failed to send payment proof email:', error)
          );

          return {
            success: true,
            message: 'Receipt uploaded successfully',
            savedReceiptPath: persistedReceipt.storedLocation,
            savedReceiptUrl: persistedReceipt.storedUrl,
            workbookUpdated: true,
            orderNumber: finalizedOrder.orderNumber,
            receipt: finalizedOrder.receipt,
          };
        } catch (error) {
          console.error('Receipt upload error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to upload receipt',
          });
        }
      }),

    dashboardSummary: adminSessionProcedure.query(async () => {
      try {
        return await getWorkbookSummary();
      } catch (error) {
        console.error('Dashboard summary error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: error instanceof Error ? error.message : 'Failed to load dashboard summary',
        });
      }
    }),
  }),

  inquiries: router({
    createInquiry: publicProcedure
      .input(z.object({
        name: z.string().min(1).max(100),
        email: z.string().email().max(255),
        phone: z.string().regex(/^[0-9+\-() ]{10,20}$/).optional(),
        subject: z.string().min(1).max(200),
        message: z.string().min(1).max(5000),
        inquiryType: z.enum(['general', 'catering', 'bulk_order', 'complaint', 'feedback']).default('general'),
      }))
      .mutation(async ({ ctx, input }) => {
        try {
          enforceRateLimit(ctx.req, 'create-inquiry', 10, 1000 * 60 * 15);
          await initializeAllWorkbooks();

          await addInquiryToExcel({
            name: input.name,
            email: input.email,
            phone: input.phone,
            subject: input.subject,
            message: input.message,
            inquiryType: input.inquiryType,
            status: 'new',
          });

          await notifyOwner({
            title: `New Inquiry: ${input.subject}`,
            content: `From: ${input.name} (${input.email})\nPhone: ${input.phone || 'N/A'}\nType: ${input.inquiryType}\n\nMessage:\n${input.message}`,
          });

          return {
            success: true,
            message: 'Inquiry submitted successfully',
          };
        } catch (error) {
          console.error('Inquiry creation error:', error);
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: error instanceof Error ? error.message : 'Failed to create inquiry',
          });
        }
      }),

    getAllInquiries: adminSessionProcedure.query(async () => {
      try {
        return { success: true, message: 'Check Excel file for inquiries' };
      } catch (error) {
        console.error('Get inquiries error:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Failed to get inquiries',
        });
      }
    }),
  }),
});

export type AppRouter = typeof appRouter;
