import { z } from 'zod';
import { getCatalog } from './catalog-storage';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_GROQ_MODEL = 'llama-3.1-8b-instant';
const FALLBACK_GROQ_MODEL = 'gemma2-9b-it';
const FALLBACK_BLOG_IMAGE =
  'https://d2xsxph8kpxj0f.cloudfront.net/310519663417086272/fTUGaCUm9YQhQkvWWi8FLU/peaceful-taste-logo_09e2b0c8.jpg';

const generatedArticleSchema = z.object({
  title: z.string().min(1).max(180),
  seoTitle: z.string().max(180).optional().default(''),
  metaDescription: z.string().max(220).optional().default(''),
  excerpt: z.string().max(420).optional().default(''),
  category: z.string().max(100).optional().default('Nigerian Food Tips'),
  tags: z.array(z.string().min(1).max(60)).optional().default([]),
  heroImageHint: z.string().max(140).optional().default('Peaceful Taste Nigerian food'),
  heroImageAlt: z.string().max(180).optional().default(''),
  heroImageCaption: z.string().max(260).optional().default(''),
  content: z.string().min(600).max(22000),
});

type GeneratedArticle = z.infer<typeof generatedArticleSchema>;

type ProductImageCandidate = {
  id: string;
  name: string;
  category: string;
  description: string;
  image: string;
};

function getUnsplashKey() {
  return process.env.UNSPLASH_ACCESS_KEY || process.env.SPLASH_ACCESS_KEY || process.env.SPLASH_API_KEY || '';
}

function trimTo(value: string, maxLength: number) {
  const clean = value.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).replace(/\s+\S*$/, '')}…`;
}

function firstUsefulParagraph(content: string) {
  return (
    content
      .split(/\n{2,}/)
      .map((paragraph) => paragraph.replace(/^#+\s+/, '').trim())
      .find((paragraph) => paragraph.length > 70) || ''
  );
}

function uniqueTags(values: string[]) {
  const seen = new Set<string>();
  return values
    .map((value) => value.replace(/[^\w\s-]/g, '').trim())
    .filter((value) => value.length >= 2)
    .filter((value) => {
      const key = value.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 8);
}

function ensureArticleStructure(content: string, topic: string) {
  let next = content.trim();

  if (!/^##\s+/m.test(next)) {
    next = `## Why this matters for Nigerian food lovers\n\n${next}`;
  }

  if (!/##\s+faq/i.test(next)) {
    next += `\n\n## FAQ\n\n### Is this advice suitable for everyday Nigerian meals?\n\nYes. The guidance is designed for practical Nigerian eating patterns, including busy mornings, workdays, family meals, and next-day food delivery.\n\n### How can Peaceful Taste products fit into this topic?\n\nPeaceful Taste products may be used as convenient options when you need prepared meals, drinks, pastries, parfaits, or cakes without losing sight of freshness and portion control.\n\n### What is the biggest mistake to avoid?\n\nThe most common mistake is planning food only when hunger has already become urgent. Better planning makes it easier to choose balanced, satisfying options.\n\n### Does this replace medical nutrition advice?\n\nNo. This article is for general food education. Anyone managing a medical condition should follow advice from a qualified health professional.`;
  }

  if (!/##\s+conclusion/i.test(next)) {
    next += `\n\n## Conclusion\n\n${topic} is easier to manage when meals are planned with freshness, portion size, delivery timing, and real-life Nigerian routines in mind. A thoughtful approach helps customers enjoy food that is convenient, satisfying, and suitable for the day ahead.`;
  }

  return next;
}

function normalizeGeneratedArticle(article: GeneratedArticle, topic: string) {
  const title = trimTo(article.title || topic, 155);
  const content = ensureArticleStructure(article.content, topic);
  const paragraph = firstUsefulParagraph(content);
  const excerpt = trimTo(
    article.excerpt.length >= 80
      ? article.excerpt
      : paragraph || `A practical Peaceful Taste guide to ${topic.toLowerCase()} for Nigerian food lovers.`,
    300
  );
  const category = trimTo(article.category || 'Nigerian Food Tips', 80);
  const tags = uniqueTags([
    ...(article.tags || []),
    category,
    'Peaceful Taste',
    'Nigerian food',
    'Healthy eating',
    'Magboro',
    'Lagos',
    'Food delivery',
  ]);
  const metaDescription = trimTo(
    article.metaDescription.length >= 80
      ? article.metaDescription
      : `${excerpt} Practical Peaceful Taste food guidance for Magboro, Arepo, Ibafo, Mowe and Lagos customers.`,
    175
  );

  return {
    title,
    excerpt,
    content,
    category,
    tags: tags.length >= 4 ? tags : uniqueTags([...tags, 'Food culture', 'Meal planning', 'Lagos-Ibadan Expressway']),
    heroImageHint: article.heroImageHint || topic,
    heroImageAlt: trimTo(article.heroImageAlt || `${title} by Peaceful Taste Nigerian food blog`, 155),
    heroImageCaption: trimTo(article.heroImageCaption || `Peaceful Taste food guide: ${title}`, 210),
    seoTitle: trimTo(article.seoTitle || `${title} | Peaceful Taste Food Blog`, 155),
    metaDescription,
  };
}

function shouldRetryArticle(article: GeneratedArticle) {
  return article.content.length < 4500 || article.tags.length < 4 || article.metaDescription.length < 70 || article.excerpt.length < 70;
}

function jsonFromText(text: string) {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced || text.match(/\{[\s\S]*\}/)?.[0] || text;
  return JSON.parse(candidate);
}

function scoreImageCandidate(candidate: ProductImageCandidate, query: string) {
  const haystack = `${candidate.name} ${candidate.category} ${candidate.description}`.toLowerCase();
  const terms = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length > 2);

  return terms.reduce((total, term) => total + (haystack.includes(term) ? 1 : 0), 0);
}

function chooseHeroImage(candidates: ProductImageCandidate[], hint: string) {
  if (!candidates.length) {
    return FALLBACK_BLOG_IMAGE;
  }

  const [best] = candidates
    .map((candidate) => ({
      candidate,
      score: scoreImageCandidate(candidate, hint),
    }))
    .sort((a, b) => b.score - a.score);

  return best?.candidate.image || candidates[0].image || FALLBACK_BLOG_IMAGE;
}

async function getProductImageCandidates() {
  const catalog = await getCatalog();
  const categoryNames = new Map(catalog.categories.map((category) => [category.id, category.name]));

  return catalog.products
    .filter((product) => product.image && product.isActive !== false)
    .map((product) => ({
      id: String(product.id),
      name: product.name,
      category: categoryNames.get(product.categoryId) || 'Peaceful Taste product',
      description: product.description || '',
      image: product.image,
    }))
    .slice(0, 40);
}

async function fetchUnsplashImages(query: string) {
  const accessKey = getUnsplashKey();
  if (!accessKey) return [];

  const url = new URL('https://api.unsplash.com/search/photos');
  url.searchParams.set('query', query);
  url.searchParams.set('per_page', '3');
  url.searchParams.set('orientation', 'landscape');
  url.searchParams.set('content_filter', 'high');

  try {
    const response = await fetch(url, {
      headers: {
        Authorization: `Client-ID ${accessKey}`,
        'Accept-Version': 'v1',
      },
    });

    if (!response.ok) return [];

    const data = (await response.json()) as {
      results?: Array<{
        alt_description?: string | null;
        description?: string | null;
        urls?: { regular?: string; small?: string };
        links?: { html?: string };
        user?: { name?: string };
      }>;
    };

    return (data.results || [])
      .map((item) => ({
        url: item.urls?.regular || item.urls?.small || '',
        alt: trimTo(item.alt_description || item.description || `${query} food image`, 140),
        caption: trimTo(
          `${item.alt_description || item.description || query}${item.user?.name ? ` - photo by ${item.user.name} on Unsplash` : ''}`,
          180
        ),
      }))
      .filter((item) => item.url);
  } catch (error) {
    console.warn('[ArticleGenerator] Unsplash image lookup failed:', error);
    return [];
  }
}

function buildInlineImageMarkdown(images: Array<{ url: string; alt: string; caption: string }>) {
  if (!images.length) return '';

  return images
    .map((image) => `\n\n![${image.alt} | ${image.caption}](${image.url})`)
    .join('');
}

function buildLocalEditorialDraft(input: {
  topic: string;
  productImages: ProductImageCandidate[];
  inlineImages: Array<{ url: string; alt: string; caption: string }>;
  reason?: string;
}) {
  const lowerTopic = input.topic.toLowerCase();
  const breakfast = /breakfast|morning|parfait|yoghurt/.test(lowerTopic);
  const hydration = /drink|hydration|zobo|tiger|yoghurt/.test(lowerTopic);
  const mealPlanning = /lunch|meal|work|family|delivery|budget|planning/.test(lowerTopic);
  const heroHint = breakfast
    ? 'fruit parfait yoghurt breakfast'
    : hydration
      ? 'zobo yoghurt tiger nut drink'
      : mealPlanning
        ? 'Nigerian meals rice soup delivery'
        : 'Peaceful Taste Nigerian food';
  const productNames = input.productImages.map((product) => product.name);
  const recommendations = [
    productNames.find((name) => /parfait/i.test(name)) || 'Fruit Parfait',
    productNames.find((name) => /yoghurt|yogurt/i.test(name)) || 'Yoghurt',
    productNames.find((name) => /zobo/i.test(name)) || 'Zobo',
    productNames.find((name) => /tiger/i.test(name)) || 'Tiger Nut Drink',
    productNames.find((name) => /rice|soup|chicken|meal/i.test(name)) || 'fresh Nigerian meals',
  ].filter(Boolean);
  const inlineImageMarkdown = buildInlineImageMarkdown(input.inlineImages.slice(0, 2));
  const title = trimTo(input.topic.replace(/\s+/g, ' ').trim().replace(/^./, (char) => char.toUpperCase()), 120);
  const content = `## Why this topic matters for Nigerian food lovers

Food choices are rarely just about hunger. For many customers in Magboro, Arepo, Ibafo, Mowe, Lagos and the Lagos-Ibadan Expressway corridor, food must fit around work, school runs, traffic, family routines, delivery timing and budget. ${title} is therefore a practical conversation, not a trend. A good food decision should be satisfying, fresh, realistic and easy to repeat.

Peaceful Taste serves customers who often need food that feels homemade but still works with a busy schedule. That is why this guide focuses on everyday food education: how to think about portions, freshness, hydration, snack choices and next-day delivery without turning food into a complicated project.
${inlineImageMarkdown}

## What to consider before choosing a meal

The first question is not always "what tastes good?" Taste matters, but the better question is "what does my day require?" A long workday may need a more filling meal with protein and carbohydrates. A light morning may call for yoghurt, fruit parfait or a modest snack. A family gathering may need a mix of meals, drinks and pastries so that different people have suitable options.

Helpful considerations include:

- How soon the food will be eaten after delivery.
- Whether the meal needs to stay chilled.
- How filling the food should be.
- Whether children, older adults or guests will be eating.
- Whether drinks, snacks or pastries are needed alongside the main meal.
- Whether the address and landmark are clear enough for next-day delivery.

These details sound simple, but they are often the difference between a smooth order and a stressful one.

## Practical nutrition context

Balanced eating does not mean every plate must look perfect. In real Nigerian life, it means paying attention to variety over time. A meal pattern that includes grains or starchy foods, protein, vegetables or fruit, fluids and sensible snacks is usually easier to maintain than a strict plan that people abandon after two days.

For example, a customer who wants a lighter start to the day may find that ${recommendations[0]} is a convenient option because it combines creaminess, fruit and texture in a way that feels satisfying without being heavy. Someone who prefers a drink may choose ${recommendations[1]} or ${recommendations[2]} as part of a planned breakfast or workday snack. For a more filling day, a Nigerian meal with a protein option can support better satiety.

This is general food education, not medical nutrition advice. Anyone managing diabetes, kidney disease, allergies, pregnancy-related concerns or other health conditions should follow professional guidance.

## Common mistakes customers can avoid

One common mistake is ordering too late for an event or household need. Peaceful Taste deliveries are next-day deliveries, so customers should plan ahead, especially for cakes, pastries, drinks and larger meal orders. Another mistake is forgetting storage. Chilled products should not be left in a warm car or on a kitchen counter for too long.

Customers also sometimes under-order drinks or sides for gatherings. Meals may be enough for the main plate, but guests often appreciate a drink, pastry or light snack. This is where products such as ${recommendations[3]} or pastries may be a practical addition, depending on the occasion.

## How to plan better orders

Start with the number of people, then decide whether the order is for breakfast, lunch, dinner, snacks or a mixed event. Next, think about timing. If the food is for work, choose items that are easy to serve and less messy. If it is for home, consider variety so that different appetites are covered.

A simple planning approach:

1. Choose the main food or product category.
2. Add a drink if the meal will be eaten away from home.
3. Add a snack or pastry for longer workdays or guests.
4. Confirm delivery location, address and landmark.
5. Store chilled items properly after delivery.

## Where Peaceful Taste products fit naturally

Peaceful Taste products should be viewed as practical support for real routines. ${recommendations[0]} may be useful for breakfast or a light meal. ${recommendations[1]} can support customers who want a chilled dairy-style option. ${recommendations[2]} may suit customers looking for a familiar Nigerian drink. ${recommendations[3]} may be a convenient drink for work, home or weekend plans. For fuller eating, ${recommendations[4]} can help customers who need something more substantial.

The key is not to order everything at once. The better approach is to match the product to the moment.

## Food safety and freshness notes

Freshness depends on both preparation and handling. Once food has been delivered, customers should keep chilled drinks, parfaits and yoghurt refrigerated. Hot meals should be eaten within a reasonable period or stored safely. Cakes and pastries should be kept covered and protected from heat, dust and moisture.

If an order is for guests, it is wise to plan serving time before delivery day. This reduces waste and helps the food appear at its best.

## FAQ

### Does Peaceful Taste offer same-day delivery?

Peaceful Taste currently focuses on next-day deliveries. Customers should place orders early so preparation, packaging and delivery can be handled properly.

### What products are useful for breakfast?

Fruit parfait, yoghurt and selected drinks may be convenient breakfast options, depending on appetite and preference.

### What should I order for a workday meal?

A filling Nigerian meal with a drink or light snack is often practical. The best choice depends on how long your day is and whether you have refrigeration available.

### How should chilled products be stored?

Parfaits, yoghurt and similar chilled products should be refrigerated soon after delivery and kept cold until consumed.

### Can I order for family or office needs?

Yes. For family or office orders, it helps to plan portions, drinks, snacks and delivery details ahead of time.

### Are these articles medical advice?

No. Peaceful Taste articles provide general food education and lifestyle guidance. For personal medical nutrition advice, speak with a qualified professional.

## Conclusion

${title} is ultimately about making food choices easier, fresher and more realistic. With clear planning, good storage habits and thoughtful product choices, customers can enjoy Nigerian food, drinks, snacks and light meals without unnecessary stress. Peaceful Taste can support that routine with prepared options that fit next-day delivery and everyday life.`;

  return normalizeGeneratedArticle(
    {
      title,
      seoTitle: `${title} | Peaceful Taste Food Guide`,
      metaDescription: `Peaceful Taste guidance on ${input.topic.toLowerCase()} for customers in Magboro, Arepo, Ibafo, Mowe and Lagos.`,
      excerpt: `Useful notes on ${input.topic.toLowerCase()} for customers planning meals, storage, and 12 to 24 hour delivery after payment.`,
      category: breakfast ? 'Breakfast and Healthy Eating' : hydration ? 'Drinks and Hydration' : 'Nigerian Food Tips',
      tags: ['Peaceful Taste', 'Nigerian food', 'Healthy eating', 'Meal planning', 'Magboro', 'Lagos'],
      heroImageHint: heroHint,
      heroImageAlt: `${title} by Peaceful Taste Nigerian food blog`,
      heroImageCaption: `Peaceful Taste guide to ${input.topic.toLowerCase()}.`,
      content,
    },
    input.topic
  );
}

function buildSystemPrompt() {
  return [
    'You are a senior food journalist, nutrition writer, SEO strategist, and Google EEAT content specialist writing for Peaceful Taste.',
    'Write in professional British English.',
    'This is not a recipe blog. It is food, nutrition, lifestyle, healthy eating, Nigerian food culture, and food education connected to a food business.',
    'Avoid generic AI content, exaggerated claims, medical claims, keyword stuffing, and hard selling.',
    'Articles must feel publication-quality, practical, balanced, human, and AdSense-friendly.',
    'Naturally recommend Peaceful Taste products as useful options, never as aggressive adverts.',
    'Return only valid JSON matching the requested schema. Do not include markdown fences.',
  ].join('\n');
}

function buildUserPrompt(input: {
  topic: string;
  products: ProductImageCandidate[];
  inlineImages: Array<{ url: string; alt: string; caption: string }>;
  retry?: boolean;
}) {
  const productList = input.products
    .slice(0, 25)
    .map((product) => `- ${product.name} (${product.category}): ${product.description}`)
    .join('\n');
  const imageInstructions = input.inlineImages.length
    ? `Use these exact image markdown blocks naturally between major sections where relevant:${buildInlineImageMarkdown(input.inlineImages)}`
    : 'Do not invent image URLs. If no inline image is available, write without inline images.';

  return `
Topic: ${input.topic}
${input.retry ? '\nThe previous draft was too short or incomplete. This time, write a fuller 1,300-1,800 word article and complete every SEO field.' : ''}

Peaceful Taste products available for natural internal recommendations:
${productList || '- Fruit parfait, yoghurt, zobo, tiger nut drink, cakes, pastries, puff puff, soups, rice meals and Nigerian meals.'}

Article requirements:
- 1,200 to 2,000 words.
- Use H2 and H3 headings in markdown.
- Include specific explanations, practical takeaways, common mistakes, benefits, drawbacks, and balanced recommendations.
- Include 3 to 8 natural Peaceful Taste product recommendations using soft wording like "may be a convenient option".
- Include a 5 to 8 question FAQ section.
- Include a clear conclusion.
- Use Nigerian and Lagos/Magboro/Arepo/Ibafo/Mowe/Lagos-Ibadan Expressway local context naturally.
- Choose the most relevant Peaceful Taste product type for the hero image and describe it in heroImageHint.
- ${imageInstructions}

Return JSON with exactly these fields:
{
  "title": "human article headline",
  "seoTitle": "SEO title under 160 characters",
  "metaDescription": "SEO meta description under 180 characters",
  "excerpt": "short article excerpt",
  "category": "article category",
  "tags": ["tag1", "tag2"],
  "heroImageHint": "best matching Peaceful Taste product/image type",
  "heroImageAlt": "SEO optimised hero alt text",
  "heroImageCaption": "short descriptive hero caption",
  "content": "full markdown article"
}
`;
}

async function requestGroqArticle(input: {
  apiKey: string;
  topic: string;
  productImages: ProductImageCandidate[];
  inlineImages: Array<{ url: string; alt: string; caption: string }>;
  retry?: boolean;
  model?: string;
}) {
  const model = input.model || process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
  const response = await fetch(GROQ_API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${input.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model,
      temperature: input.retry ? 0.45 : 0.55,
      max_tokens: input.retry ? 4600 : 3600,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user', content: buildUserPrompt({ topic: input.topic, products: input.productImages, inlineImages: input.inlineImages, retry: input.retry }) },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    const error = new Error(`Groq article generation failed: ${response.status} ${errorText.slice(0, 240)}`) as Error & {
      status?: number;
      model?: string;
    };
    error.status = response.status;
    error.model = model;
    throw error;
  }

  const completion = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = completion.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('Groq did not return article content.');
  }

  try {
    return generatedArticleSchema.parse(jsonFromText(content));
  } catch (error) {
    console.warn('[ArticleGenerator] Groq returned imperfect JSON:', error);
    throw new Error('Groq returned an incomplete draft. Please try again.');
  }
}

type ArticleTopicSlot = 'morning' | 'evening';

function getDailyTopic(slot: ArticleTopicSlot = 'morning') {
  const topics = [
    'How to build a healthier Nigerian breakfast routine without losing flavour',
    'Smart workplace lunch planning for busy professionals in Lagos and Ogun routes',
    'What makes parfait a practical breakfast or light meal for Nigerian customers',
    'Healthy hydration habits: zobo, yoghurt drinks, tiger nut drink and water in daily life',
    'How families can plan next-day food delivery without stress or waste',
    'Choosing satisfying Nigerian meals for energy, comfort and balanced portions',
    'Food safety and freshness tips for delivered meals, pastries, parfaits and drinks',
    'Healthy snack decisions for school, work and weekend gatherings',
    'How to plan celebration food with cakes, pastries, drinks and Nigerian meals',
    'Practical food budgeting tips for Nigerian households that still want quality meals',
    'How to plan balanced Nigerian rice meals for work, family and weekend gatherings',
    'A practical guide to storing parfait, yoghurt, zobo and chilled drinks safely',
    'What busy Lagos families should know before ordering next-day food delivery',
    'How Nigerian snacks can fit into school runs, office breaks and small events',
    'Why hydration matters for productivity, appetite and everyday Nigerian routines',
    'How to choose office meals that feel satisfying without slowing the workday',
    'A practical guide to pairing Nigerian meals with drinks, pastries and light snacks',
    'Food freshness habits customers should know before ordering cakes and pastries',
    'How to plan weekend food orders for guests without overspending or wasting food',
    'Simple meal planning habits for Magboro, Arepo, Ibafo, Mowe and Lagos households',
  ];
  const dayNumber = Math.floor(Date.now() / 86_400_000);
  const slotOffset = slot === 'evening' ? 1 : 0;
  return topics[(dayNumber * 2 + slotOffset) % topics.length];
}

export async function generateFoodArticleDraft(input: { topic?: string; topicSlot?: ArticleTopicSlot } = {}) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    throw new Error('GROQ_API_KEY is not configured.');
  }

  const topic = input.topic?.trim() || getDailyTopic(input.topicSlot);
  const productImages = await getProductImageCandidates();
  const inlineImages = await fetchUnsplashImages(`${topic} Nigerian food healthy eating`);
  let parsed: GeneratedArticle;

  try {
    parsed = await requestGroqArticle({ apiKey, topic, productImages, inlineImages });
    if (shouldRetryArticle(parsed)) {
      parsed = await requestGroqArticle({ apiKey, topic, productImages, inlineImages, retry: true });
    }
  } catch (error) {
    const typedError = error as Error & { status?: number; model?: string };
    const preferredModel = process.env.GROQ_MODEL || DEFAULT_GROQ_MODEL;
    const fallbackModel = process.env.GROQ_FALLBACK_MODEL || FALLBACK_GROQ_MODEL;

    if (typedError.status === 429 && fallbackModel && fallbackModel !== preferredModel) {
      try {
        parsed = await requestGroqArticle({ apiKey, topic, productImages, inlineImages, model: fallbackModel });
      } catch (fallbackError) {
        console.warn('[ArticleGenerator] Groq fallback model unavailable, using local editorial draft:', fallbackError);
        const normalizedFallback = buildLocalEditorialDraft({
          topic,
          productImages,
          inlineImages,
          reason: fallbackError instanceof Error ? fallbackError.message : typedError.message,
        });
        const fallbackHeroImage = chooseHeroImage(productImages, `${normalizedFallback.heroImageHint} ${normalizedFallback.title} ${topic}`);
        return {
          title: normalizedFallback.title,
          excerpt: normalizedFallback.excerpt,
          content: normalizedFallback.content,
          category: normalizedFallback.category,
          tags: normalizedFallback.tags,
          featuredImage: fallbackHeroImage,
          imageAltText: normalizedFallback.heroImageAlt,
          seoTitle: normalizedFallback.seoTitle,
          metaDescription: normalizedFallback.metaDescription,
          heroImageCaption: normalizedFallback.heroImageCaption,
        };
      }
    } else if (typedError.status === 429) {
      const normalizedFallback = buildLocalEditorialDraft({ topic, productImages, inlineImages, reason: typedError.message });
      const fallbackHeroImage = chooseHeroImage(productImages, `${normalizedFallback.heroImageHint} ${normalizedFallback.title} ${topic}`);
      return {
        title: normalizedFallback.title,
        excerpt: normalizedFallback.excerpt,
        content: normalizedFallback.content,
        category: normalizedFallback.category,
        tags: normalizedFallback.tags,
        featuredImage: fallbackHeroImage,
        imageAltText: normalizedFallback.heroImageAlt,
        seoTitle: normalizedFallback.seoTitle,
        metaDescription: normalizedFallback.metaDescription,
        heroImageCaption: normalizedFallback.heroImageCaption,
      };
    } else {
      throw error;
    }
  }

  const normalized = normalizeGeneratedArticle(parsed, topic);
  const heroImage = chooseHeroImage(productImages, `${parsed.heroImageHint} ${parsed.title} ${topic}`);

  return {
    title: normalized.title,
    excerpt: normalized.excerpt,
    content: normalized.content,
    category: normalized.category,
    tags: normalized.tags,
    featuredImage: heroImage,
    imageAltText: normalized.heroImageAlt,
    seoTitle: normalized.seoTitle,
    metaDescription: normalized.metaDescription,
    heroImageCaption: normalized.heroImageCaption,
  };
}
