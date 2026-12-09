import type { Product } from '@/lib/products';

type ArticleLike = {
  title?: string;
  excerpt?: string;
  category?: string;
  tags?: string[];
  content?: string;
};

const relatedPatterns: Array<{ terms: RegExp; categoryIds: string[] }> = [
  { terms: /cake|birthday|celebration|dessert/i, categoryIds: ['cakes'] },
  { terms: /parfait|breakfast|fruit|granola/i, categoryIds: ['parfait'] },
  { terms: /yoghurt|yogurt|dairy|chilled/i, categoryIds: ['yoghurt'] },
  { terms: /zobo|hibiscus|hydration|drink/i, categoryIds: ['zobo'] },
  { terms: /tiger\s*nut|tigernut|hydration|drink/i, categoryIds: ['tiger-nut'] },
  { terms: /pastr|snack|puff|chin|pie|small chops|office break/i, categoryIds: ['pastries'] },
  { terms: /rice|jollof|spaghetti|soup|meal|lunch|family|workplace|office|protein/i, categoryIds: ['only-food'] },
];

function articleText(article: ArticleLike) {
  return `${article.title ?? ''} ${article.excerpt ?? ''} ${article.category ?? ''} ${(article.tags ?? []).join(' ')} ${article.content ?? ''}`;
}

function hasImage(product: Product) {
  return Boolean(product.image?.trim());
}

function scoreProduct(product: Product, text: string) {
  const productText = `${product.name} ${product.categoryId} ${product.description ?? ''}`.toLowerCase();
  const lowered = text.toLowerCase();
  let score = 0;

  if (hasImage(product)) score += 12;
  if (product.isBestSeller) score += 4;
  if (product.isNew) score += 2;
  if (lowered.includes(product.categoryId.toLowerCase())) score += 3;

  product.name
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length > 2)
    .forEach((term) => {
      if (lowered.includes(term)) score += 2;
    });

  relatedPatterns.forEach((pattern) => {
    if (pattern.terms.test(text) && pattern.categoryIds.includes(product.categoryId)) {
      score += 8;
    }
    if (pattern.terms.test(productText) && pattern.terms.test(text)) {
      score += 3;
    }
  });

  return score;
}

export function getRelatedProductsForArticle(
  products: Product[],
  article: ArticleLike,
  limit = 4,
) {
  const text = articleText(article);
  const activeProducts = products.filter((product) => product.isActive !== false);
  const scored = activeProducts
    .map((product) => ({ product, score: scoreProduct(product, text) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score || Number(hasImage(b.product)) - Number(hasImage(a.product)));

  const primary = scored.map(({ product }) => product);
  const fallback = activeProducts
    .filter((product) => !primary.some((selected) => selected.id === product.id))
    .sort((a, b) => Number(hasImage(b)) - Number(hasImage(a)) || Number(Boolean(b.isBestSeller)) - Number(Boolean(a.isBestSeller)));

  return [...primary, ...fallback].slice(0, limit);
}

export function getArticleVisualFallback(products: Product[], article: ArticleLike) {
  return getRelatedProductsForArticle(products, article, 1)[0];
}
