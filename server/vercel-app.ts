// @ts-nocheck
import express from "express";
import { mountPeacefulGatewayReceiver } from './gateway-express-route';
import { createExpressMiddleware } from "@trpc/server/adapters/express";
import { readAdminSessionFromRequest } from "./_core/adminSession";
import { registerOAuthRoutes } from "./_core/oauth";
import { createContext } from "./_core/context";
import { enforceRateLimit } from "./_core/rateLimit";
import { applySecurityHeaders } from "./_core/securityHeaders";
import { appRouter } from "./routers";
import {
  initializeAllWorkbooks,
  prepareInquiriesWorkbookBuffer,
  prepareOrdersWorkbookBuffer,
} from "./excel-storage";
import { sendOrderNotificationEmails } from "./email";
import { createArticle, listArticles } from "./admin-management-storage";
import { generateFoodArticleDraft } from "./article-generator";
import { z } from "zod";

const orderEmailSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(255),
  product: z.string().trim().min(1).max(200),
  price: z.union([
    z.number().finite().nonnegative(),
    z.string().trim().min(1).max(60),
  ]),
});

function escapeXml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function serializeJsonLd(value: unknown) {
  return (JSON.stringify(value) || 'null')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function cleanArticleText(value: unknown) {
  return escapeXml(String(value || '').replace(/\*\*|__|`/g, '').trim());
}

function cleanTopicCase(value: unknown) {
  return String(value || '')
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\bpopular\s+nigerian\s+launch\b/gi, 'popular Nigerian lunch')
    .replace(/\bnigerian\b/gi, 'Nigerian')
    .replace(/\blagos\b/gi, 'Lagos')
    .replace(/\bogun\b/gi, 'Ogun')
    .replace(/\bmagboro\b/gi, 'Magboro')
    .replace(/\barepo\b/gi, 'Arepo')
    .replace(/\bibafo\b/gi, 'Ibafo')
    .replace(/\bmowe\b/gi, 'Mowe');
}

function publicArticleTitle(title: unknown) {
  const replaced = cleanTopicCase(title || 'Peaceful Taste food guide').replace(/popular Nigerian launch/gi, 'popular Nigerian lunch');
  if (/^popular Nigerian lunch$/i.test(replaced)) return 'Popular Nigerian Lunch Ideas';
  return replaced;
}

function publicArticleExcerpt(excerpt: unknown, title: unknown = '') {
  const cleaned = String(excerpt || '').trim().replace(/\s+/g, ' ');
  const softened = cleaned
    .replace(/\bpopular\s+nigerian\s+launch\b/gi, 'popular Nigerian lunch')
    .replace(/^A practical Peaceful Taste guide to (.+) for customers in /i, 'Peaceful Taste notes on $1 for customers in ')
    .replace(/\bexpert guide\b/gi, 'practical guide')
    .replace(/\bexpert tips and recommendations\b/gi, 'practical tips')
    .replace(/\bexpert tips\b/gi, 'practical tips');
  const repeatedFallback = softened.match(
    /^A practical Peaceful Taste food guide for customers thinking about (.+), freshness, meal planning and next-day delivery\.$/i
  );

  if (repeatedFallback) {
    const topic = cleanTopicCase(repeatedFallback[1]);
    return `Useful notes on ${topic} for customers planning meals, storage, and delivery within 12 to 24 hours after payment.`;
  }

  if (/^Elevate your Nigerian meal experience/i.test(softened)) {
    return 'Learn how to pair Nigerian meals with chilled drinks, pastries, and light snacks for a more balanced order.';
  }

  if (!softened && title) {
    return `Helpful Peaceful Taste notes on ${cleanTopicCase(title)} for Nigerian food, delivery planning, and everyday ordering.`;
  }

  return softened;
}

function publicArticleContent(content: unknown) {
  return String(content || '')
    .replace(/\bpopular\s+nigerian\s+launch\b/gi, 'popular Nigerian lunch')
    .replace(/\bexpert guide\b/gi, 'practical guide')
    .replace(/\bexpert tips and recommendations\b/gi, 'practical tips')
    .replace(/\bexpert tips\b/gi, 'practical tips');
}

function lagosDateKey(value: Date | string = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';

  // Lagos is UTC+1 year-round; use this key to prevent duplicate daily auto-posts.
  return new Date(date.getTime() + 60 * 60 * 1000).toISOString().slice(0, 10);
}

function renderArticleBody(content: string) {
  return String(content || '')
    .split(/\r?\n/)
    .map((rawLine) => {
      const line = rawLine.trim();
      if (!line) return '';
      const heading = line.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length >= 3 ? 'h3' : 'h2';
        return `<${level}>${cleanArticleText(heading[2])}</${level}>`;
      }
      const image = line.match(/^!\[(.*?)\]\((https:\/\/[^)\s]+)\)$/i);
      if (image) {
        const [alt, caption] = image[1].split('|').map((value) => value.trim());
        return `<figure><img src="${escapeXml(image[2])}" alt="${escapeXml(alt || 'Peaceful Taste food article image')}" loading="lazy" decoding="async" />${caption ? `<figcaption>${escapeXml(caption)}</figcaption>` : ''}</figure>`;
      }
      const listItem = line.match(/^(?:[-*]|\d+[.)])\s+(.+)$/);
      if (listItem) return `<p class="muted">&#8226; ${cleanArticleText(listItem[1])}</p>`;
      const quote = line.match(/^>\s+(.+)$/);
      if (quote) return `<blockquote>${cleanArticleText(quote[1])}</blockquote>`;
      return `<p class="muted">${cleanArticleText(line)}</p>`;
    })
    .join('');
}

function renderDynamicBlogArticle(article: any) {
  const siteUrl = 'https://peacefultaste.vercel.app';
  const url = `${siteUrl}/blog/${article.slug}`;
  const title = publicArticleTitle(article.title);
  const excerpt = publicArticleExcerpt(article.excerpt, article.title);
  const description = publicArticleExcerpt(article.metaDescription || article.excerpt, article.title) || excerpt;
  const logo = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663417086272/fTUGaCUm9YQhQkvWWi8FLU/peaceful-taste-logo_09e2b0c8.jpg';
  const image = /^https:\/\//i.test(String(article.featuredImage || '')) ? article.featuredImage : logo;
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: title,
    description,
    image,
    url,
    mainEntityOfPage: url,
    datePublished: article.publishedAt || article.updatedAt,
    dateModified: article.updatedAt,
    author: { '@type': 'Organization', name: 'Peaceful Taste', url: siteUrl },
    publisher: { '@type': 'Organization', name: 'Peaceful Taste', logo: { '@type': 'ImageObject', url: logo } },
  };

  return `<!doctype html>
<html lang="en-NG"><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>${escapeXml(title)} | Peaceful Taste</title><meta name="description" content="${escapeXml(description)}"/><meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1"/>
<link rel="canonical" href="${escapeXml(url)}"/><meta property="og:type" content="article"/><meta property="og:title" content="${escapeXml(title)} | Peaceful Taste"/><meta property="og:description" content="${escapeXml(description)}"/><meta property="og:url" content="${escapeXml(url)}"/><meta property="og:image" content="${escapeXml(image)}"/><meta name="twitter:card" content="summary_large_image"/>
<meta name="google-adsense-account" content="ca-pub-8893595624599413"/><meta name="theme-color" content="#0f1419"/><link rel="preconnect" href="https://res.cloudinary.com" crossorigin/><link rel="preload" as="font" type="font/woff2" href="/fonts/poppins-400-latin.woff2" crossorigin/><link rel="preload" as="font" type="font/woff2" href="/fonts/playfair-display-latin.woff2" crossorigin/><link rel="stylesheet" href="/app-styles.css"/><script async fetchpriority="low" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-8893595624599413" crossorigin="anonymous"></script><script type="application/ld+json">${serializeJsonLd(schema)}</script>
<style>body{margin:0;background:#0f1419;color:#f5efe5;font-family:Arial,sans-serif;line-height:1.7}.shell{max-width:1000px;margin:auto;padding:24px 18px 64px}.nav{display:flex;gap:16px;flex-wrap:wrap;padding:16px 0;border-bottom:1px solid #3a342b}.hero,.article{margin-top:24px;padding:clamp(20px,5vw,42px);border:1px solid #3a342b;border-radius:28px;background:#11181c}.muted{color:#b9c4bd}a{color:#d6a96d}h1{font-size:clamp(2rem,6vw,4rem);line-height:1.08}h2{margin-top:2rem}img{width:100%;height:auto;border-radius:20px}blockquote{border-left:4px solid #d6a96d;padding:12px 18px;background:#172026}</style></head><body><div id="root"><main class="shell"><nav class="nav"><a href="/">Home</a><a href="/shop">Shop</a><a href="/blog">Food Blog</a><a href="/delivery-policy">Delivery</a></nav><article><header class="hero"><p>${escapeXml(article.category || 'Peaceful Taste Food Blog')}</p><h1>${escapeXml(title)}</h1><p class="muted">${escapeXml(excerpt)}</p>${image !== logo ? `<img src="${escapeXml(image)}" alt="${escapeXml(publicArticleTitle(article.imageAltText || title))}" width="1200" height="675" decoding="async"/>` : ''}</header><section class="article">${renderArticleBody(publicArticleContent(article.content))}</section><section class="article"><h2>Continue with Peaceful Taste</h2><p><a href="/shop">Browse current food and drink products</a> or <a href="/blog">read more food guides</a>.</p></section></article></main></div><script type="module" src="/app-entry.js"></script></body></html>`;
}

export function createVercelApp() {
  const app = express();
  const apiRouter = express.Router();

  app.disable('x-powered-by');

  mountPeacefulGatewayReceiver(app);

  app.use(express.json({ limit: "12mb" }));
  app.use(express.urlencoded({ limit: "12mb", extended: true }));
  app.use((req, res, next) => {
    applySecurityHeaders(res);

    if (req.path.startsWith('/trpc') || req.path.startsWith('/api/trpc') || req.path === '/health' || req.path === '/api/health') {
      res.setHeader('Cache-Control', 'no-store');
    }

    next();
  });

  const warmWorkbooks = async () => {
    try {
      await initializeAllWorkbooks();
    } catch (err) {
      console.error("[Excel] Initialization error:", err);
    }
  };

  registerOAuthRoutes(apiRouter);

  apiRouter.use(
    "/trpc",
    createExpressMiddleware({
      router: appRouter,
      createContext,
    })
  );

  apiRouter.get("/health", (_req, res) => {
    res.status(200).json({ ok: true });
  });

  apiRouter.get("/blog-sitemap.xml", async (_req, res) => {
    try {
      const articles = (await listArticles())
        .filter((article) => article.status === 'published' && article.slug)
        .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      const urls = articles.map((article) => {
        const location = `https://peacefultaste.vercel.app/blog/${encodeURIComponent(article.slug)}`;
        const updatedAt = new Date(article.updatedAt || article.publishedAt || article.createdAt);
        const lastModified = Number.isNaN(updatedAt.getTime())
          ? ''
          : `<lastmod>${updatedAt.toISOString()}</lastmod>`;
        return `<url><loc>${escapeXml(location)}</loc>${lastModified}<changefreq>monthly</changefreq><priority>0.75</priority></url>`;
      });
      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;

      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
      res.status(200).send(sitemap);
    } catch (error) {
      console.error('[SEO] Blog sitemap generation failed:', error);
      res.status(500).type('text/plain').send('Unable to generate blog sitemap.');
    }
  });

  apiRouter.get("/blog-page", async (req, res) => {
    const slug = typeof req.query.slug === 'string' ? req.query.slug : '';
    if (!/^[a-z0-9-]{1,120}$/.test(slug)) {
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
      res.status(404).type('text/plain').send('Article not found.');
      return;
    }

    try {
      const article = (await listArticles()).find(
        (item) => item.slug === slug && item.status === 'published'
      );
      if (!article) {
        res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
        res.status(404).type('text/plain').send('Article not found.');
        return;
      }

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=3600');
      res.status(200).send(renderDynamicBlogArticle(article));
    } catch (error) {
      console.error('[SEO] Dynamic blog article rendering failed:', error);
      res.setHeader('X-Robots-Tag', 'noindex, nofollow, noarchive');
      res.status(500).type('text/plain').send('Unable to render article.');
    }
  });

  const handleAutoBlogCron = async (req, res) => {
    const cronSecret = process.env.CRON_SECRET;
    if (!cronSecret || req.headers.authorization !== `Bearer ${cronSecret}`) {
      res.status(401).json({ ok: false, error: "Unauthorized" });
      return;
    }

    try {
      const todayKey = lagosDateKey();
      const existingAutoArticle = (await listArticles()).find((article) => {
        if (article.createdBy !== "system-groq-writer" || article.status !== "published") return false;
        return lagosDateKey(article.publishedAt || article.createdAt) === todayKey;
      });

      if (existingAutoArticle) {
        res.status(200).json({
          ok: true,
          skipped: true,
          reason: "Auto blog article already published today.",
          articleId: existingAutoArticle.id,
          title: existingAutoArticle.title,
        });
        return;
      }

      const topicSlot = "morning";
      const generated = await generateFoodArticleDraft({ topicSlot });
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
        status: "published",
        actor: {
          id: "system-groq-writer",
          name: "Peaceful Taste Groq Writer",
          email: "system@peacefultaste",
          role: "super_admin",
        },
      });

      res.status(200).json({
        ok: true,
        articleId: article.id,
        status: article.status,
        topicSlot,
        title: article.title,
      });
    } catch (error) {
      console.error("[Cron] Auto blog article generation failed:", error);
      res.status(500).json({
        ok: false,
        error: error instanceof Error ? error.message : "Auto blog article generation failed",
      });
    }
  };

  apiRouter.get("/cron/daily-blog", handleAutoBlogCron);

  apiRouter.all("/order-email", async (req, res) => {
    if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      res.status(405).json({
        success: false,
        error: "Method not allowed",
      });
      return;
    }

    try {
      enforceRateLimit(req, 'order-email', 20, 1000 * 60 * 15);
    } catch (error) {
      res.status(429).json({
        success: false,
        error: error instanceof Error ? error.message : "Too many requests",
      });
      return;
    }

    const parsed = orderEmailSchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        error: "Invalid request body",
        details: parsed.error.flatten(),
      });
      return;
    }

    try {
      await sendOrderNotificationEmails(parsed.data);
      res.status(200).json({ success: true });
    } catch (error) {
      console.error("[Email] Failed to send order emails:", error);
      res.status(500).json({
        success: false,
        error: "Failed to send order emails",
      });
    }
  });

  apiRouter.get("/admin/export/orders", async (_req, res) => {
    if (!readAdminSessionFromRequest(_req)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    await warmWorkbooks();
    const buffer = await prepareOrdersWorkbookBuffer();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="peaceful-taste-orders.xlsx"'
    );
    res.setHeader("Content-Length", String(buffer.length));
    res.send(buffer);
  });

  apiRouter.get("/admin/export/inquiries", async (_req, res) => {
    if (!readAdminSessionFromRequest(_req)) {
      res.status(403).json({ error: "Forbidden" });
      return;
    }

    await warmWorkbooks();
    const buffer = await prepareInquiriesWorkbookBuffer();
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="peaceful-taste-inquiries.xlsx"'
    );
    res.setHeader("Content-Length", String(buffer.length));
    res.send(buffer);
  });

  // Vercel's Node function path can arrive either already stripped of `/api`
  // or with the original prefix, depending on how the function is invoked.
  app.use(apiRouter);
  app.use("/api", apiRouter);

  return app;
}

export default createVercelApp();
