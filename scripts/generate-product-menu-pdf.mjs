import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

const SITE_URL = 'https://peacefultaste.vercel.app';
const SHOP_URL = `${SITE_URL}/shop`;
const CATALOG_URL = `${SITE_URL}/api/trpc/catalog.getCatalog?input=${encodeURIComponent(JSON.stringify({ json: null }))}`;
const OUTPUT_PATH = path.join(process.cwd(), 'client', 'public', 'peaceful-taste-product-menu.pdf');
const LOCAL_CATALOG_PATH = path.join(process.cwd(), 'data', 'catalog.json');

const BRAND = {
  name: 'Peaceful Taste',
  tagline: 'Premium Catering | Nigerian Foods, Snacks, Drinks & Desserts',
  phone: '+234 902 262 1323',
  whatsapp: 'https://wa.me/2349022621323?text=Hello%20Peaceful%20Taste%2C%20I%20would%20like%20to%20place%20an%20order.',
  email: 'queenofpeace323@gmail.com',
  address: 'Gasline, Magboro, Lagos-Ibadan Expressway, Ogun State, Nigeria',
  instagram: '@peacefultaste',
  facebook: 'peacefultaste',
  tiktok: '@peacefultaste_',
  bank: 'Providus Bank | ELYSIUM ENT (PEACEFUL TASTE) | 1105925610',
  logoUrl:
    'https://d2xsxph8kpxj0f.cloudfront.net/310519663417086272/fTUGaCUm9YQhQkvWWi8FLU/peaceful-taste-logo_09e2b0c8.jpg',
};

const DELIVERY_NOTICE =
  'PLEASE NOTE THAT ALL ORDERS ARE DELIVERED WITHIN 12 TO 24 HOURS AFTER PAYMENT IS MADE. KINDLY ORDER ON TIME. YOU CAN PLACE YOUR ORDERS VIA OUR WEBSITE OR WHATSAPP. THANK YOU.';

const COLORS = {
  forest: rgb(0.02, 0.20, 0.10),
  forest2: rgb(0.03, 0.12, 0.09),
  cream: rgb(0.96, 0.91, 0.81),
  gold: rgb(0.84, 0.62, 0.34),
  brown: rgb(0.43, 0.23, 0.12),
  white: rgb(1, 1, 1),
  softWhite: rgb(0.98, 0.96, 0.91),
  muted: rgb(0.40, 0.44, 0.40),
  line: rgb(0.83, 0.78, 0.67),
};

function formatNaira(value) {
  const amount = Number(value || 0);
  return `NGN ${new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 }).format(amount)}`;
}

function cleanText(value = '') {
  return String(value)
    .replace(/[₦]/g, 'NGN ')
    .replace(/[^\x20-\x7E]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(text, font, size, maxWidth) {
  const words = cleanText(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';

  words.forEach((word) => {
    const next = line ? `${line} ${word}` : word;
    if (font.widthOfTextAtSize(next, size) <= maxWidth) {
      line = next;
    } else {
      if (line) lines.push(line);
      line = word;
    }
  });

  if (line) lines.push(line);
  return lines;
}

function drawWrappedText(page, text, { x, y, width, font, size, color, lineHeight = size * 1.25, maxLines = 999 }) {
  const lines = wrapText(text, font, size, width).slice(0, maxLines);
  lines.forEach((line, index) => {
    page.drawText(line, { x, y: y - index * lineHeight, size, font, color });
  });
  return y - lines.length * lineHeight;
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Failed to fetch ${url}: ${response.status}`);
  return response.json();
}

async function loadCatalog() {
  try {
    const payload = await fetchJson(CATALOG_URL);
    const catalog = payload?.result?.data?.json || payload?.[0]?.result?.data?.json;
    if (!catalog?.categories || !catalog?.products) {
      throw new Error('Live catalog response did not include categories and products.');
    }
    return catalog;
  } catch (error) {
    console.warn('[MenuPDF] Live catalog unavailable, using local fallback:', error.message);
    return JSON.parse(await readFile(LOCAL_CATALOG_PATH, 'utf8'));
  }
}

function forceJpgUrl(url) {
  if (!url || !url.includes('res.cloudinary.com')) return url;
  return url.replace('/f_auto/', '/f_jpg/').replace('/q_auto/', '/q_auto:good/');
}

async function fetchImageBytes(url) {
  if (!url) return undefined;
  const response = await fetch(url);
  if (!response.ok) return undefined;
  const contentType = response.headers.get('content-type') || '';
  const bytes = new Uint8Array(await response.arrayBuffer());
  return { bytes, contentType };
}

async function embedImage(pdfDoc, url) {
  try {
    const fetched = await fetchImageBytes(url);
    if (!fetched) return undefined;
    if (fetched.contentType.includes('png')) return pdfDoc.embedPng(fetched.bytes);
    if (fetched.contentType.includes('jpeg') || fetched.contentType.includes('jpg')) return pdfDoc.embedJpg(fetched.bytes);
  } catch (error) {
    console.warn('[MenuPDF] Image skipped:', url, error.message);
  }
  return undefined;
}

async function getQrImage(pdfDoc) {
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=420x420&margin=16&data=${encodeURIComponent(SHOP_URL)}`;
  return embedImage(pdfDoc, qrUrl);
}

function categoryName(categories, id) {
  return categories.find((category) => category.id === id)?.name || 'Peaceful Taste Menu';
}

function categoryDisplayRank(category) {
  if (category.id === 'quick-meals') return -1;
  return Number(category.sortOrder || 0);
}

function groupProducts(catalog) {
  const categories = [...catalog.categories].sort((a, b) => {
    const rankDifference = categoryDisplayRank(a) - categoryDisplayRank(b);
    if (rankDifference) return rankDifference;
    return String(a.name).localeCompare(String(b.name));
  });
  const products = catalog.products
    .filter((product) => product.isActive !== false)
    .sort((a, b) => String(a.name).localeCompare(String(b.name)));

  return categories
    .map((category) => ({
      ...category,
      products: products.filter((product) => product.categoryId === category.id),
    }));
}

function drawHeader(page, fonts, title) {
  const { width, height } = page.getSize();
  page.drawRectangle({ x: 0, y: height - 48, width, height: 48, color: COLORS.forest });
  page.drawText(BRAND.name.toUpperCase(), { x: 36, y: height - 31, size: 13, font: fonts.bold, color: COLORS.gold });
  page.drawText(title, { x: width - 280, y: height - 31, size: 10, font: fonts.regular, color: COLORS.softWhite });
}

function drawFooter(page, fonts, pageNumber) {
  const { width } = page.getSize();
  page.drawLine({ start: { x: 36, y: 34 }, end: { x: width - 36, y: 34 }, thickness: 0.7, color: COLORS.line });
  page.drawText(`${BRAND.phone} | ${BRAND.email} | ${SITE_URL}`, {
    x: 36,
    y: 18,
    size: 8.5,
    font: fonts.regular,
    color: COLORS.muted,
  });
  page.drawText(`Page ${pageNumber}`, { x: width - 72, y: 18, size: 8.5, font: fonts.regular, color: COLORS.muted });
}

function drawNotice(page, fonts, x, y, width) {
  page.drawRectangle({ x, y: y - 46, width, height: 46, color: COLORS.forest });
  page.drawRectangle({ x: x + 4, y: y - 42, width: width - 8, height: 38, color: COLORS.forest2 });
  drawWrappedText(page, DELIVERY_NOTICE, {
    x: x + 14,
    y: y - 17,
    width: width - 28,
    font: fonts.bold,
    size: 8.2,
    color: COLORS.softWhite,
    lineHeight: 10,
    maxLines: 3,
  });
}

function drawProductRow(page, fonts, product, x, y, width) {
  page.drawText(cleanText(product.name), { x, y, size: 10.5, font: fonts.bold, color: COLORS.forest });
  page.drawText(formatNaira(product.price), { x: x + width - 92, y, size: 10, font: fonts.bold, color: COLORS.brown });
  const meta = [product.size, cleanText(product.description)].filter(Boolean).join(' | ');
  drawWrappedText(page, meta, {
    x,
    y: y - 14,
    width: width - 10,
    font: fonts.regular,
    size: 8,
    color: COLORS.muted,
    lineHeight: 10,
    maxLines: 2,
  });
}

async function drawCategoryImage(pdfDoc, page, products, x, y, size) {
  const productWithImage = products.find((product) => product.image?.trim());
  if (!productWithImage) return false;
  const image = await embedImage(pdfDoc, forceJpgUrl(productWithImage.image));
  if (!image) return false;

  page.drawRectangle({ x, y, width: size, height: size, color: COLORS.cream });
  page.drawImage(image, { x: x + 4, y: y + 4, width: size - 8, height: size - 8 });
  return true;
}

async function createMenuPdf() {
  const catalog = await loadCatalog();
  const categories = groupProducts(catalog);
  const productCount = categories.reduce((total, category) => total + category.products.length, 0);

  const pdfDoc = await PDFDocument.create();
  pdfDoc.setTitle('Peaceful Taste Product Menu');
  pdfDoc.setAuthor('Peaceful Taste');
  pdfDoc.setSubject('Peaceful Taste branded product menu with delivery notice and QR code');
  pdfDoc.setKeywords(['Peaceful Taste', 'Product Menu', 'Nigerian Food', 'Parfait', 'Cakes', 'Drinks']);

  const fonts = {
    regular: await pdfDoc.embedFont(StandardFonts.Helvetica),
    bold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
    italic: await pdfDoc.embedFont(StandardFonts.HelveticaOblique),
  };

  const logo = await embedImage(pdfDoc, BRAND.logoUrl);
  const qr = await getQrImage(pdfDoc);

  let page = pdfDoc.addPage([595, 842]);
  let pageNumber = 1;
  const { width, height } = page.getSize();

  page.drawRectangle({ x: 0, y: 0, width, height, color: COLORS.cream });
  page.drawRectangle({ x: 0, y: height - 245, width, height: 245, color: COLORS.forest });
  page.drawCircle({ x: width - 70, y: height - 45, size: 140, color: rgb(0.05, 0.30, 0.15), opacity: 0.45 });
  page.drawCircle({ x: 45, y: height - 220, size: 105, color: rgb(0.84, 0.62, 0.34), opacity: 0.18 });

  if (logo) {
    page.drawImage(logo, { x: 38, y: height - 142, width: 96, height: 96 });
  }
  page.drawText('PEACEFUL', { x: 150, y: height - 85, size: 36, font: fonts.bold, color: COLORS.gold });
  page.drawText('TASTE', { x: 153, y: height - 122, size: 30, font: fonts.bold, color: COLORS.white });
  page.drawText(cleanText(BRAND.tagline), { x: 154, y: height - 145, size: 10, font: fonts.regular, color: COLORS.softWhite });
  page.drawText('PRODUCT MENU', { x: 38, y: height - 208, size: 28, font: fonts.bold, color: COLORS.white });
  page.drawText(`${productCount} active shop products | Updated ${new Date().toLocaleDateString('en-NG')}`, {
    x: 40,
    y: height - 229,
    size: 10,
    font: fonts.regular,
    color: COLORS.softWhite,
  });

  drawNotice(page, fonts, 38, height - 282, width - 76);

  page.drawText('Scan to order from the live shop', { x: 385, y: 455, size: 12, font: fonts.bold, color: COLORS.forest });
  if (qr) {
    page.drawRectangle({ x: 386, y: 300, width: 140, height: 140, color: COLORS.white });
    page.drawImage(qr, { x: 396, y: 310, width: 120, height: 120 });
  }
  page.drawText(SHOP_URL, { x: 374, y: 282, size: 8, font: fonts.regular, color: COLORS.brown });

  page.drawText('Key Details', { x: 40, y: 455, size: 18, font: fonts.bold, color: COLORS.forest });
  const details = [
    `Phone/WhatsApp: ${BRAND.phone}`,
    `Email: ${BRAND.email}`,
    `Address: ${BRAND.address}`,
    `Instagram: ${BRAND.instagram} | Facebook: ${BRAND.facebook} | TikTok: ${BRAND.tiktok}`,
    `Bank Transfer: ${BRAND.bank}`,
  ];
  let detailY = 430;
  details.forEach((detail) => {
    detailY = drawWrappedText(page, detail, {
      x: 42,
      y: detailY,
      width: 300,
      font: fonts.regular,
      size: 10,
      color: COLORS.brown,
      lineHeight: 14,
      maxLines: 2,
    });
  });

  page.drawText('Menu Categories', { x: 40, y: 220, size: 18, font: fonts.bold, color: COLORS.forest });
  const categoryLabels = categories.map((category) => `${category.name} (${category.products.length})`);
  drawWrappedText(page, categoryLabels.join('  |  '), {
    x: 42,
    y: 196,
    width: 500,
    font: fonts.regular,
    size: 10,
    color: COLORS.muted,
    lineHeight: 14,
  });
  drawFooter(page, fonts, pageNumber);

  for (const category of categories) {
    let productIndex = 0;
    let categoryPage = 0;

    do {
      categoryPage += 1;
      pageNumber += 1;
      page = pdfDoc.addPage([595, 842]);
      drawHeader(page, fonts, 'Branded Product Menu');
      drawFooter(page, fonts, pageNumber);

      const continued = categoryPage > 1;
      page.drawText(cleanText(continued ? `${category.name} continued` : category.name), {
        x: 38,
        y: 748,
        size: 24,
        font: fonts.bold,
        color: COLORS.forest,
      });
      drawWrappedText(
        page,
        continued
          ? 'Additional products from this category, continued from the previous page.'
          : category.description || 'Fresh Peaceful Taste products available from the live shop.',
        {
          x: 40,
          y: 724,
          width: 350,
          font: fonts.regular,
          size: 10,
          color: COLORS.muted,
          lineHeight: 13,
          maxLines: 2,
        }
      );

      if (!continued) {
        await drawCategoryImage(pdfDoc, page, category.products, 430, 655, 100);
      }

      page.drawRectangle({ x: 38, y: 620, width: 520, height: 28, color: COLORS.forest });
      page.drawText('Product', { x: 52, y: 630, size: 10, font: fonts.bold, color: COLORS.white });
      page.drawText('Price', { x: 478, y: 630, size: 10, font: fonts.bold, color: COLORS.white });

      if (!category.products.length) {
        drawWrappedText(page, 'No active products are listed in this category yet. Please check the live shop or contact Peaceful Taste on WhatsApp for current availability.', {
          x: 52,
          y: 586,
          width: 460,
          font: fonts.italic,
          size: 10,
          color: COLORS.muted,
          lineHeight: 14,
          maxLines: 4,
        });
        break;
      }

      let y = 592;
      const rowHeight = 58;
      while (productIndex < category.products.length && y >= 92) {
        const product = category.products[productIndex];
        page.drawRectangle({
          x: 38,
          y: y - 32,
          width: 520,
          height: rowHeight,
          color: productIndex % 2 === 0 ? COLORS.softWhite : rgb(0.93, 0.90, 0.82),
        });
        drawProductRow(page, fonts, product, 52, y, 480);
        productIndex += 1;
        y -= rowHeight + 4;
      }

      if (productIndex < category.products.length) {
        page.drawText('Continued on the next page.', {
          x: 42,
          y: 58,
          size: 8.5,
          font: fonts.italic,
          color: COLORS.muted,
        });
      }
    } while (productIndex < category.products.length);
  }

  const pdfBytes = await pdfDoc.save();
  await mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await writeFile(OUTPUT_PATH, pdfBytes);
  console.log(`Generated ${OUTPUT_PATH}`);
  console.log(`Products included: ${productCount}`);
}

createMenuPdf().catch((error) => {
  console.error(error);
  process.exit(1);
});
