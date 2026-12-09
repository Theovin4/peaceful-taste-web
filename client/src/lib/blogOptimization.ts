const localAreas = ['Magboro', 'Arepo', 'Ibafo', 'Mowe', 'Lagos-Ibadan Expressway', 'Lagos'];

const productLinks = [
  { label: 'cakes', href: '/products/cakes', terms: ['cake', 'cakes', 'birthday cake', 'celebration cake'] },
  { label: 'fruit parfait', href: '/products/fruit-parfait', terms: ['parfait', 'fruit parfait', 'cake parfait'] },
  { label: 'yoghurt', href: '/products/yoghurt', terms: ['yoghurt', 'yogurt'] },
  { label: 'zobo', href: '/products/zobo', terms: ['zobo', 'hibiscus drink'] },
  { label: 'tiger nut drink', href: '/products/tiger-nut-drink', terms: ['tiger nut', 'tiger nut drink', 'tigernut'] },
  { label: 'pastries', href: '/products/pastries', terms: ['pastry', 'pastries', 'meat pie', 'fish pie', 'chin-chin', 'chin chin', 'shawarma'] },
  { label: 'puff puff', href: '/products/puff-puff', terms: ['puff puff', 'puff-puff'] },
  { label: 'rice meals', href: '/products/rice-meals', terms: ['rice', 'rice meals', 'jollof rice', 'fried rice', 'ofada'] },
  { label: 'spaghetti', href: '/products/spaghetti', terms: ['spaghetti', 'pasta'] },
  { label: 'soups', href: '/products/soups', terms: ['soup', 'soups', 'egusi', 'ogbono', 'okro soup', 'afang'] },
  { label: 'pepper soup', href: '/products/pepper-soup', terms: ['pepper soup', 'catfish pepper soup', 'goat meat pepper soup'] },
  { label: 'snacks', href: '/products/snacks', terms: ['snack', 'snacks', 'small chops', 'office break'] },
  { label: 'drinks', href: '/products/drinks', terms: ['drink', 'drinks', 'chilled drinks'] },
];

function trimTo(value: string, maxLength: number) {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}…`;
}

export function inferProductKeywords(input: {
  name: string;
  categoryName: string;
  size: string;
  description: string;
}) {
  const text = `${input.name} ${input.categoryName} ${input.description}`.toLowerCase();
  const keywords = new Set<string>();

  productLinks.forEach((item) => {
    if (item.terms.some((term) => text.includes(term))) {
      keywords.add(item.label);
    }
  });

  input.categoryName && keywords.add(input.categoryName.toLowerCase());
  input.size && keywords.add(input.size.toLowerCase());
  localAreas.forEach((area) => keywords.add(area.toLowerCase()));

  return Array.from(keywords).slice(0, 10);
}

export function buildOptimizedProductFields(input: {
  name: string;
  categoryName: string;
  size: string;
  price: string;
  description: string;
}) {
  const name = input.name.trim() || 'Peaceful Taste Product';
  const categoryName = input.categoryName.trim() || 'fresh Nigerian food';
  const size = input.size.trim();
  const description =
    input.description.trim() ||
    `${name} is freshly prepared by Peaceful Taste for next-day delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.`;
  const sizeText = size ? ` ${size}` : '';

  return {
    seoTitle: trimTo(`${name}${sizeText} | ${categoryName} Delivery in Magboro and Lagos`, 150),
    metaDescription: trimTo(
      `${description} Order ${name}${sizeText} from Peaceful Taste with next-day delivery to Magboro, Arepo, Ibafo, Mowe and Lagos.`,
      155
    ),
    ingredients: inferIngredients(name, categoryName, description).join(', '),
    deliveryNotes:
      'Next-day delivery only. Order before 6:00 PM where possible. Keep chilled products refrigerated after delivery and provide a complete address with landmark.',
    imageAltText: trimTo(`${name}${sizeText} by Peaceful Taste for Nigerian food delivery`, 150),
    stockStatus: 'in_stock' as const,
    workflowStatus: 'published' as const,
  };
}

function inferIngredients(name: string, categoryName: string, description: string) {
  const text = `${name} ${categoryName} ${description}`.toLowerCase();
  if (text.includes('parfait')) return ['Yoghurt', 'Granola', 'Fresh fruit toppings', 'Cream or honey where selected'];
  if (text.includes('yoghurt') || text.includes('yogurt')) return ['Milk', 'Starter culture', 'Sweetener', 'Flavouring where selected'];
  if (text.includes('zobo')) return ['Hibiscus leaves', 'Ginger', 'Pineapple or spices where selected', 'Sweetener'];
  if (text.includes('tiger')) return ['Tiger nuts', 'Dates', 'Coconut or spices where selected', 'Water'];
  if (text.includes('cake')) return ['Cake sponge', 'Cream or buttercream', 'Sugar', 'Eggs', 'Flour', 'Flavouring'];
  if (text.includes('puff')) return ['Flour', 'Yeast', 'Sugar', 'Nutmeg', 'Oil'];
  if (text.includes('pie') || text.includes('pastr') || text.includes('chin')) return ['Flour', 'Butter or margarine', 'Seasoned filling or spices', 'Sugar where selected'];
  if (text.includes('rice')) return ['Rice', 'Vegetables', 'Seasoning', 'Protein option where selected'];
  if (text.includes('soup')) return ['Fresh vegetables or soup base', 'Seasoning', 'Protein option where selected', 'Palm oil where applicable'];
  return ['Fresh ingredients', 'Peaceful Taste seasoning', 'Customer-selected options where applicable'];
}

export function inferArticleCategory(title: string, excerpt: string, content: string) {
  const text = `${title} ${excerpt} ${content}`.toLowerCase();
  if (text.includes('cake')) return 'Cakes';
  if (text.includes('parfait')) return 'Parfait';
  if (text.includes('zobo') || text.includes('yoghurt') || text.includes('tiger')) return 'Drinks';
  if (text.includes('pastry') || text.includes('puff') || text.includes('pie') || text.includes('snack')) return 'Pastries and Snacks';
  if (text.includes('delivery')) return 'Delivery Tips';
  return 'Nigerian Food Tips';
}

export function buildOptimizedArticleFields(input: {
  title: string;
  excerpt: string;
  content: string;
}) {
  const title = input.title.trim() || 'Peaceful Taste Food Guide';
  const excerpt =
    input.excerpt.trim() ||
    trimTo(input.content.trim(), 150) ||
    'Helpful Peaceful Taste food guide for Nigerian meals, drinks, pastries, parfaits, and next-day delivery.';
  const category = inferArticleCategory(title, excerpt, input.content);
  const keywordTags = new Set<string>([
    category,
    'Peaceful Taste',
    'Nigerian food',
    ...localAreas,
  ]);

  productLinks.forEach((item) => {
    if (item.terms.some((term) => `${title} ${excerpt} ${input.content}`.toLowerCase().includes(term))) {
      keywordTags.add(item.label);
    }
  });

  return {
    category,
    tags: Array.from(keywordTags).slice(0, 8).join(', '),
    featuredImage: '',
    imageAltText: trimTo(`${title} article by Peaceful Taste`, 150),
    seoTitle: trimTo(`${title} | Peaceful Taste Nigerian Food Blog`, 150),
    metaDescription: trimTo(`${excerpt} Read Peaceful Taste food tips for Magboro, Arepo, Ibafo, Mowe and Lagos customers.`, 155),
  };
}

export type ArticleContentBlock =
  | { type: 'heading'; level: 2 | 3; html: string }
  | { type: 'paragraph'; html: string }
  | { type: 'quote'; html: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'image'; src: string; alt: string; caption?: string };

export function buildArticleBlocks(content: string): ArticleContentBlock[] {
  const blocks: ArticleContentBlock[] = [];
  const linkedTerms = new Set<string>();
  const paragraphLines: string[] = [];
  let listBuffer: Extract<ArticleContentBlock, { type: 'list' }> | null = null;

  const flushParagraph = () => {
    if (!paragraphLines.length) return;
    blocks.push({
      type: 'paragraph',
      html: linkArticleText(paragraphLines.join(' '), linkedTerms),
    });
    paragraphLines.length = 0;
  };

  const flushList = () => {
    if (!listBuffer) return;
    blocks.push(listBuffer);
    listBuffer = null;
  };

  content.split(/\r?\n/).forEach((rawLine) => {
    const line = rawLine.trim();

    if (!line) {
      flushParagraph();
      flushList();
      return;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({
        type: 'heading',
        level: heading[1].length >= 3 ? 3 : 2,
        html: linkArticleText(heading[2], linkedTerms),
      });
      return;
    }

    const image = line.match(/^!\[(.*?)\]\((https?:\/\/[^)\s]+)\)$/i);
    if (image) {
      flushParagraph();
      flushList();
      const [alt, caption] = image[1].split('|').map((value) => value.trim());
      blocks.push({
        type: 'image',
        src: image[2],
        alt: escapeHtml(alt || 'Peaceful Taste food article image'),
        caption: caption ? escapeHtml(caption) : undefined,
      });
      return;
    }

    const bullet = line.match(/^[-*]\s+(.+)$/);
    const numbered = line.match(/^\d+[.)]\s+(.+)$/);
    if (bullet || numbered) {
      flushParagraph();
      const ordered = Boolean(numbered);
      if (!listBuffer || listBuffer.ordered !== ordered) {
        flushList();
        listBuffer = { type: 'list', ordered, items: [] };
      }
      listBuffer.items.push(linkArticleText((bullet || numbered)?.[1] || line, linkedTerms));
      return;
    }

    const quote = line.match(/^>\s+(.+)$/);
    if (quote) {
      flushParagraph();
      flushList();
      blocks.push({ type: 'quote', html: linkArticleText(quote[1], linkedTerms) });
      return;
    }

    flushList();
    paragraphLines.push(line);
  });

  flushParagraph();
  flushList();

  return blocks;
}

export function linkArticleContent(content: string) {
  return buildArticleBlocks(content)
    .filter((block): block is Extract<ArticleContentBlock, { type: 'paragraph' }> => block.type === 'paragraph')
    .map((block) => block.html);
}

function linkArticleText(text: string, linkedTerms: Set<string>) {
  let html = formatInlineMarkdown(escapeHtml(text));

  productLinks.forEach((item) => {
    const term = item.terms.find((candidate) => new RegExp(`\\b${escapeRegExp(candidate)}\\b`, 'i').test(html));
    if (!term || linkedTerms.has(item.href)) return;
    linkedTerms.add(item.href);
    html = html.replace(
      new RegExp(`\\b(${escapeRegExp(term)})\\b`, 'i'),
      `<a href="${item.href}" class="font-semibold text-accent underline decoration-accent/50 underline-offset-4 hover:decoration-accent">$1</a>`
    );
  });

  return html;
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatInlineMarkdown(value: string) {
  return value
    .replace(/\*\*([^*]+)\*\*/g, '<strong class="font-semibold text-foreground">$1</strong>')
    .replace(/__([^_]+)__/g, '<strong class="font-semibold text-foreground">$1</strong>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>')
    .replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, '$1<em>$2</em>');
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
