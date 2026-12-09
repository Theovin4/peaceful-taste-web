import type { Product } from '@/lib/products';

const productText = (product: Product) =>
  `${product.name} ${product.categoryId} ${product.description ?? ''}`.toLowerCase();

const slugMatchers: Record<string, (product: Product) => boolean> = {
  cakes: (product) => product.categoryId === 'cakes' || /cake/.test(productText(product)),
  'fruit-parfait': (product) =>
    product.categoryId === 'parfait' || /fruit\s*parfait|parfait/.test(productText(product)),
  yoghurt: (product) => product.categoryId === 'yoghurt' || /yoghurt|yogurt/.test(productText(product)),
  'tiger-nut-drink': (product) =>
    product.categoryId === 'tiger-nut' || /tiger\s*nut/.test(productText(product)),
  zobo: (product) => product.categoryId === 'zobo' || /zobo/.test(productText(product)),
  pastries: (product) =>
    product.categoryId === 'pastries' && !/puff\s*puff/.test(productText(product)),
  'puff-puff': (product) => /puff\s*puff|puff/.test(productText(product)),
  soups: (product) =>
    product.categoryId === 'only-food' &&
    /soup|egusi|efo|edikang|afang|ogbono|okro|oha|ofe|banga|draw/.test(productText(product)),
  'rice-meals': (product) =>
    product.categoryId === 'only-food' &&
    /rice|jollof|fried rice|coconut rice|native rice|ofada/.test(productText(product)),
  spaghetti: (product) =>
    product.categoryId === 'only-food' && /spaghetti|pasta/.test(productText(product)),
  'pepper-soup': (product) =>
    product.categoryId === 'only-food' && /pepper\s*soup|catfish|goat\s*meat/.test(productText(product)),
  snacks: (product) =>
    product.categoryId === 'pastries' ||
    /snack|small chops|chin[\s-]*chin|doughnut|donut|meat pie|sausage|samosa|spring roll|shawarma|puff/.test(
      productText(product),
    ),
  drinks: (product) =>
    ['zobo', 'yoghurt', 'tiger-nut'].includes(product.categoryId) ||
    /drink|zobo|yoghurt|yogurt|tiger\s*nut|juice|smoothie|bottle/.test(productText(product)),
};

export function findCatalogProductForSeoSlug(products: Product[], slug: string) {
  const matcher = slugMatchers[slug];
  if (!matcher) return undefined;

  const candidates = products.filter((product) => product.isActive !== false && matcher(product));
  const candidatesWithImages = candidates.filter((product) => Boolean(product.image?.trim()));

  return (
    candidatesWithImages.find((product) => product.isBestSeller) ??
    candidatesWithImages[0] ??
    candidates.find((product) => product.isBestSeller) ??
    candidates[0]
  );
}

export function productHasRealImage(product?: Product) {
  return Boolean(product?.image?.trim());
}
