import fs from 'node:fs';
import path from 'node:path';

const SITE_URL = 'https://peacefultaste.vercel.app';
const OUTPUT_DIR = path.resolve('public');
const LOGO_URL = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663417086272/fTUGaCUm9YQhQkvWWi8FLU/peaceful-taste-logo_09e2b0c8.jpg';
const ADSENSE_CLIENT = 'ca-pub-8893595624599413';
const GOOGLE_SITE_VERIFICATION = 'CHIvQwS7Nb_zFP0y2Zl4Rbjupy6dQj1xCn9Fy8ZOhCk';
const WHATSAPP_URL = 'https://wa.me/2349022621323?text=Hello%20Peaceful%20Taste%2C%20I%20would%20like%20to%20place%20an%20order.';
const today = new Date().toISOString().slice(0, 10);
const builtAppShell = fs.existsSync(path.join(OUTPUT_DIR, 'index.html'))
  ? fs.readFileSync(path.join(OUTPUT_DIR, 'index.html'), 'utf8')
  : '';
const appAssetTags = [
  ...builtAppShell.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/gi),
  ...builtAppShell.matchAll(/<script\b[^>]*type="module"[^>]*><\/script>/gi),
]
  .map((match) => match[0])
  .join('\n  ');
const appStylesheetHref = builtAppShell.match(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"/i)?.[1] || '';
const appModuleSrc = builtAppShell.match(/<script\b[^>]*type="module"[^>]*src="([^"]+)"/i)?.[1] || '';

if (appStylesheetHref && appModuleSrc) {
  fs.copyFileSync(
    path.join(OUTPUT_DIR, appStylesheetHref.replace(/^\//, '')),
    path.join(OUTPUT_DIR, 'app-styles.css')
  );
  fs.writeFileSync(path.join(OUTPUT_DIR, 'app-entry.js'), `import ${JSON.stringify(appModuleSrc)};\n`);
}
const googleReviews = [
  ['Sarah Winter', 5, 'Delightful taste and quick delivery. I give it a 100.'],
  ['Nwafor Ugochukwu Emmanuel', 5, 'Taste and see how refreshing this can be. Great food and amazing service!'],
  ['Louise Anne', 5, 'The best so far.. lovely taste'],
  ['x-boyz ijeoma', 4, 'I ordered online and received my food neatly packed, and I received it on time.'],
  ['Vincent Augustine Junior', 5, "Her culinary experience is to die for, I'll definitely be ordering more."],
];

function cleanTopicCase(value) {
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

function publicArticleTitle(title) {
  const replaced = cleanTopicCase(title || 'Peaceful Taste food guide').replace(/popular Nigerian launch/gi, 'popular Nigerian lunch');
  if (/^popular Nigerian lunch$/i.test(replaced)) return 'Popular Nigerian Lunch Ideas';
  return replaced;
}

function publicArticleExcerpt(excerpt, title = '') {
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

function publicArticleContent(content) {
  return String(content || '')
    .replace(/\bpopular\s+nigerian\s+launch\b/gi, 'popular Nigerian lunch')
    .replace(/\bexpert guide\b/gi, 'practical guide')
    .replace(/\bexpert tips and recommendations\b/gi, 'practical tips')
    .replace(/\bexpert tips\b/gi, 'practical tips');
}

function sanitizePublicArticle(article) {
  const title = publicArticleTitle(article.title);
  const excerpt = publicArticleExcerpt(article.excerpt, article.title);
  return {
    ...article,
    title,
    seoTitle: publicArticleTitle(article.seoTitle || title),
    excerpt,
    metaDescription: publicArticleExcerpt(article.metaDescription || excerpt, article.title),
    content: publicArticleContent(article.content),
  };
}

async function fetchPublicTrpcQuery(procedure, input = null) {
  const url = new URL(`${SITE_URL}/api/trpc/${procedure}`);
  url.searchParams.set('input', JSON.stringify({ json: input }));
  const response = await fetch(url, {
    headers: { 'user-agent': 'PeacefulTasteSeoBuilder/1.0' },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`${procedure} returned HTTP ${response.status}`);
  const payload = await response.json();
  return payload?.result?.data?.json;
}

async function fetchPublicTrpcQueryWithRetry(procedure, input = null) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      return await fetchPublicTrpcQuery(procedure, input);
    } catch (error) {
      if (attempt === 3) throw error;
      console.warn(`[SEO] Retrying ${procedure} after attempt ${attempt} failed.`);
    }
  }
}

async function loadPublishedArticles() {
  const summaries = await fetchPublicTrpcQueryWithRetry('blog.listPublished');
  if (!Array.isArray(summaries)) throw new Error('Published article list is unavailable.');

  const selected = summaries
    .filter((article) => /^[a-z0-9-]{1,120}$/.test(String(article?.slug || '')))
    .slice(0, 100);
  const articles = [];
  for (let index = 0; index < selected.length; index += 5) {
    const batch = await Promise.all(
      selected.slice(index, index + 5).map(async (article) => {
        const result = await fetchPublicTrpcQueryWithRetry('blog.getPublishedBySlug', { slug: article.slug });
        if (!result) throw new Error(`Published article ${article.slug} is unavailable.`);
        return sanitizePublicArticle(result);
      })
    );
    articles.push(...batch);
  }
  return articles;
}

const publishedArticles = await loadPublishedArticles();

function serializeJsonLd(value) {
  return (JSON.stringify(value) ?? 'null')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function reviewCards() {
  return googleReviews
    .map(([name, rating, text]) => `<article><p class="price">${'★'.repeat(rating)}${'☆'.repeat(5 - rating)}</p><p class="muted">"${escapeHtml(text)}"</p><p><strong>${escapeHtml(name)}</strong><br><span class="muted">Google Business Profile</span></p></article>`)
    .join('');
}

const products = [
  ['cakes', 'Cakes', 'cakes', 'Cakes', 45000, 'Premium celebration cakes for birthdays, office treats, intimate events, and Lagos gifting. Each cake is prepared fresh with a clean finish and careful packaging.', ['Cake sponge', 'Buttercream or cream cheese frosting', 'Sugar', 'Eggs', 'Flour'], ['fruit-parfait', 'pastries', 'puff-puff']],
  ['fruit-parfait', 'Fruit Parfait', 'parfait', 'Parfait', 3000, 'Chilled fruit parfait layered with creamy yoghurt, crunchy granola, and fresh fruit notes for a refreshing Nigerian dessert or breakfast treat.', ['Yoghurt', 'Granola', 'Fruit toppings', 'Honey or sweetener'], ['yoghurt', 'zobo', 'tiger-nut-drink']],
  ['yoghurt', 'Yoghurt', 'yoghurt', 'Yoghurt', 2500, 'Smooth bottled yoghurt made for chilled delivery, office refreshment, home orders, and event packs.', ['Milk', 'Starter culture', 'Sugar or sweetener'], ['fruit-parfait', 'zobo', 'tiger-nut-drink']],
  ['tiger-nut-drink', 'Tiger Nut Drink', 'drinks', 'Drinks', 1700, 'Creamy Nigerian tiger nut drink with a rich local taste profile, bottled for chilled delivery and easy ordering.', ['Tiger nuts', 'Dates', 'Coconut or spices where selected', 'Water'], ['zobo', 'yoghurt', 'fruit-parfait']],
  ['zobo', 'Zobo', 'drinks', 'Drinks', 1200, 'Refreshing hibiscus zobo drink bottled for Nigerian food orders, parties, snacks, and chilled daily refreshment.', ['Hibiscus leaves', 'Ginger', 'Pineapple or spices where selected', 'Sweetener'], ['tiger-nut-drink', 'yoghurt', 'puff-puff']],
  ['pastries', 'Pastries', 'pastries', 'Pastries', 1500, 'Fresh Nigerian pastries and snacks including pies, doughnuts, chin-chin, shawarma, and quick bites for personal orders and small gatherings.', ['Flour', 'Butter or margarine', 'Seasoned fillings', 'Sugar or spices depending on item'], ['puff-puff', 'cakes', 'zobo']],
  ['puff-puff', 'Puff Puff', 'pastries', 'Pastries', 1500, 'Soft golden Nigerian puff puff prepared for snack boxes, small chops, home orders, and event trays.', ['Flour', 'Yeast', 'Sugar', 'Nutmeg', 'Oil'], ['pastries', 'zobo', 'cakes']],
  ['soups', 'Nigerian Soups', 'soups', 'Soups', 6500, 'Fresh Nigerian soups prepared for home meals, family bowls, office lunch, and next-day delivery around Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway, and Lagos.', ['Fresh soup base', 'Vegetables where applicable', 'Protein options where selected', 'Peaceful Taste seasoning'], ['rice-meals', 'pepper-soup', 'zobo']],
  ['rice-meals', 'Rice Meals', 'rice-meals', 'Rice Meals', 4500, 'Jollof rice, fried rice, coconut rice, and Nigerian rice meal packs prepared for clear portions and reliable delivery.', ['Rice', 'Vegetables where applicable', 'Tomato or curry base where selected', 'Seasoning'], ['spaghetti', 'soups', 'drinks']],
  ['spaghetti', 'Spaghetti', 'spaghetti', 'Spaghetti', 4000, 'Tasty spaghetti meal packs for lunch, family meals, small events, and simple next-day ordering.', ['Spaghetti', 'Tomato or pepper sauce', 'Vegetables where selected', 'Seasoning'], ['rice-meals', 'zobo', 'pastries']],
  ['pepper-soup', 'Pepper Soup', 'pepper-soup', 'Pepper Soup', 6000, 'Warm Nigerian pepper soup prepared for comfort meals, evening cravings, and small family orders.', ['Pepper soup spice blend', 'Fresh pepper', 'Herbs where selected', 'Protein option where selected'], ['soups', 'rice-meals', 'drinks']],
  ['snacks', 'Snacks', 'snacks', 'Snacks', 1500, 'Nigerian snacks and small chops-style treats for cravings, office sharing, children parties, and events.', ['Flour or snack base', 'Sugar or savoury seasoning', 'Fillings where selected'], ['puff-puff', 'pastries', 'drinks']],
  ['drinks', 'Drinks', 'drinks', 'Drinks', 1200, 'Chilled bottled drinks including zobo, yoghurt, tiger nut drink, and refreshments for meals, snacks, and events.', ['Drink-specific base', 'Sweetener where selected', 'Natural flavouring or spices where applicable'], ['zobo', 'yoghurt', 'tiger-nut-drink']],
].map(([slug, name, categorySlug, categoryName, price, description, ingredients, related]) => ({ slug, name, categorySlug, categoryName, price, description, ingredients, related }));

const categories = [
  ['cakes', 'Cakes in Lagos, Arepo and Magboro', 'Order premium celebration cakes from Peaceful Taste with next-day delivery support across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.', ['cakes']],
  ['drinks', 'Zobo, Tiger Nut Drink and Bottled Refreshments', 'Shop chilled Nigerian drinks including zobo, tiger nut drink, and yoghurt from Peaceful Taste for Magboro, Arepo, Ibafo, Mowe, and Lagos delivery.', ['zobo', 'tiger-nut-drink', 'yoghurt']],
  ['pastries', 'Nigerian Pastries and Snacks', 'Order puff puff, pies, chin-chin, doughnuts, shawarma, and Nigerian pastries from Peaceful Taste.', ['pastries', 'puff-puff']],
  ['parfait', 'Fruit Parfait Cups', 'Order chilled fruit parfait cups layered with yoghurt, fruit, and granola from Peaceful Taste.', ['fruit-parfait']],
  ['yoghurt', 'Bottled Yoghurt', 'Shop smooth bottled yoghurt from Peaceful Taste with next-day chilled delivery support.', ['yoghurt']],
  ['soups', 'Nigerian Soups in Magboro, Ibafo, Mowe and Lagos', 'Order Nigerian soups from Peaceful Taste with next-day delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway and selected Lagos routes.', ['soups', 'pepper-soup']],
  ['rice-meals', 'Rice Meals and Nigerian Food Trays', 'Order jollof rice, fried rice, coconut rice and Nigerian rice meals from Peaceful Taste for Magboro, Ibafo, Mowe and Lagos delivery.', ['rice-meals', 'spaghetti']],
  ['spaghetti', 'Spaghetti Meal Packs', 'Order Peaceful Taste spaghetti meal packs for next-day delivery around Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway and selected Lagos routes.', ['spaghetti']],
  ['pepper-soup', 'Pepper Soup Delivery', 'Order warm Nigerian pepper soup from Peaceful Taste for next-day delivery around Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway and selected Lagos routes.', ['pepper-soup']],
  ['snacks', 'Nigerian Snacks and Small Chops', 'Order Nigerian snacks including puff puff, chin-chin, pies, doughnuts and snack packs from Peaceful Taste with local delivery support.', ['snacks', 'puff-puff', 'pastries']],
].map(([slug, title, description, productSlugs]) => ({ slug, title, description, productSlugs }));

const productSeoDetails = {
  cakes: {
    longDescription: 'Peaceful Taste cakes are made for birthdays, office surprises, family gifting, and intimate events around Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
    bestFor: ['Birthday surprises', 'Office celebrations', 'Family gifting', 'Small event dessert tables'],
    storage: 'Keep cakes in a cool place and refrigerate if they will not be served soon. Avoid direct sunlight, hot cars, and rough handling after delivery.',
    reviewNote: 'Verified cake reviews will appear here after real customer feedback is collected.',
    faqs: [['How early should I order a cake?', 'Order at least one day ahead. Larger cakes and custom requests should be discussed earlier on WhatsApp.'], ['Can I request a custom cake?', 'Yes. Send the size, flavour, colour idea, date, and delivery location through WhatsApp.']],
  },
  'fruit-parfait': {
    longDescription: 'Peaceful Taste fruit parfait is a chilled cup for breakfast, dessert, office refreshment, gifting, and light snacking. It is layered for neat delivery and should be enjoyed cold.',
    bestFor: ['Breakfast cups', 'Office snacks', 'Dessert after meals', 'Light gifting'],
    storage: 'Keep refrigerated immediately after delivery. Consume chilled and avoid leaving the cup in heat or direct sunlight.',
    reviewNote: 'Verified parfait customer comments will be added here as real orders are reviewed.',
    faqs: [['Is the parfait delivered cold?', 'It is prepared as a chilled product and should be refrigerated after delivery.'], ['Can I order parfait in bulk?', 'Yes. Bulk parfait cups should be discussed early on WhatsApp.']],
  },
  yoghurt: {
    longDescription: 'Peaceful Taste yoghurt is bottled for chilled refreshment, snack pairings, office packs, school packs, and home fridge stocking.',
    bestFor: ['Office refreshment', 'Snack pairings', 'Home fridge stocking', 'Small event drink packs'],
    storage: 'Keep refrigerated and consume chilled. Do not leave bottled yoghurt in hot spaces for long periods.',
    reviewNote: 'Yoghurt reviews will be displayed after verified customer feedback is available.',
    faqs: [['Should I refrigerate the yoghurt?', 'Yes. Refrigerate immediately after delivery and consume chilled.'], ['Can yoghurt be ordered with pastries?', 'Yes. It pairs well with pastries, puff puff, chin-chin, and parfait orders.']],
  },
  'tiger-nut-drink': {
    longDescription: 'Peaceful Taste tiger nut drink is a creamy Nigerian drink for food pairings, family orders, snack packs, and event refreshment.',
    bestFor: ['Local drink lovers', 'Food pairings', 'Event refreshment', 'Family drink orders'],
    storage: 'Keep refrigerated. Shake gently before serving if natural settling occurs.',
    reviewNote: 'Verified drink reviews will be added as customer feedback becomes available.',
    faqs: [['Does tiger nut drink need refrigeration?', 'Yes. It should be refrigerated after delivery and served chilled.'], ['Can I order 30cl or 35cl bottles?', 'Available sizes depend on what is active in the shop at the time of ordering.']],
  },
  zobo: {
    longDescription: 'Peaceful Taste zobo is a refreshing bottled hibiscus drink for Nigerian meals, pastries, puff puff, office lunch, and party packs.',
    bestFor: ['Rice and food pairings', 'Snack packs', 'Office lunch drinks', 'Small party refreshment'],
    storage: 'Keep refrigerated and serve chilled. Avoid keeping zobo in direct heat after delivery.',
    reviewNote: 'Verified zobo reviews will be added here as real customer feedback is collected.',
    faqs: [['Is zobo good with pastries?', 'Yes. Zobo pairs well with puff puff, pies, chin-chin, and many Nigerian meals.'], ['How should I store zobo?', 'Keep it refrigerated and drink chilled for best taste.']],
  },
  pastries: {
    longDescription: 'Peaceful Taste pastries are useful for office treats, personal cravings, small gatherings, and Nigerian snack packs with drinks.',
    bestFor: ['Office treats', 'Small chops tables', 'Family snack orders', 'Drink pairings'],
    storage: 'Keep pastries covered and in a cool place. Reheat suitable items gently if needed.',
    reviewNote: 'Verified pastry reviews will be added once customer feedback is available.',
    faqs: [['Can pastries be ordered in bulk?', 'Yes. Bulk pastry orders depend on quantity, timing, and current shop availability.'], ['What drinks pair well with pastries?', 'Zobo, yoghurt, tiger nut drink, and parfait cups are good add-ons.']],
  },
  'puff-puff': {
    longDescription: 'Peaceful Taste puff puff is a familiar Nigerian snack for quick enjoyment, party packs, office sharing, and small chops-style orders.',
    bestFor: ['Small chops trays', 'Children parties', 'Office sharing', 'Weekend snack orders'],
    storage: 'Best enjoyed fresh. Keep covered after delivery and avoid leaving it exposed for long periods.',
    reviewNote: 'Verified puff puff reviews will be shown after real customer feedback is collected.',
    faqs: [['Is puff puff best eaten fresh?', 'Yes. Puff puff is best enjoyed fresh after delivery.'], ['Can I add drinks to puff puff?', 'Yes. Zobo, yoghurt, and tiger nut drink are useful pairings.']],
  },
  soups: {
    longDescription: 'Peaceful Taste Nigerian soups are prepared for home meals, family bowls, office lunch support, weekend cravings, and small gatherings across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
    bestFor: ['Home lunch or dinner', 'Family food bowls', 'Weekend meals', 'Office lunch support'],
    storage: 'Keep soup covered and refrigerate if it will not be eaten immediately. Reheat properly before serving.',
    reviewNote: 'Verified Google Business Profile soup reviews will be displayed here once real review text is available.',
    faqs: [['Can I choose the soup type?', 'Yes. Choose available soup products in the shop or contact Peaceful Taste on WhatsApp.'], ['Can soup be ordered in family portions?', 'Yes. Family and bulk portions should be confirmed on WhatsApp.']],
  },
  'rice-meals': {
    longDescription: 'Peaceful Taste rice meals are designed for customers who want satisfying Nigerian food with straightforward ordering and clear delivery planning.',
    bestFor: ['Lunch packs', 'Family meals', 'Office orders', 'Small event trays'],
    storage: 'Serve warm where possible. Refrigerate leftovers quickly and reheat thoroughly before eating.',
    reviewNote: 'Verified Google reviews for rice meals will be added when real review text is available.',
    faqs: [['Can I order rice meals for office lunch?', 'Yes. Office and bulk lunch packs can be arranged through WhatsApp.'], ['Are protein options included?', 'Protein options depend on the active product and order details.']],
  },
  spaghetti: {
    longDescription: 'Peaceful Taste spaghetti is prepared for lunch packs, home dinners, office food, and small gatherings.',
    bestFor: ['Office lunch', 'Home meals', 'Children meals', 'Small group orders'],
    storage: 'Serve warm. If keeping for later, refrigerate promptly and reheat properly before eating.',
    reviewNote: 'Real Google or customer reviews for spaghetti will be shown after verified feedback is available.',
    faqs: [['Can spaghetti be ordered in trays?', 'Yes, tray or bulk spaghetti orders should be discussed on WhatsApp.'], ['Can I pair spaghetti with drinks?', 'Yes. Zobo, yoghurt, tiger nut drink, or bottled drinks are good add-ons.']],
  },
  'pepper-soup': {
    longDescription: 'Peaceful Taste pepper soup is made for customers who want a warm Nigerian meal with a bold, comforting flavour profile.',
    bestFor: ['Evening meals', 'Comfort food', 'Family bowls', 'Small gatherings'],
    storage: 'Serve hot where possible. Refrigerate leftovers and reheat thoroughly before serving.',
    reviewNote: 'Verified pepper soup reviews will appear here after real Google/customer review text is available.',
    faqs: [['Can I choose the protein?', 'Protein availability depends on active products and custom order confirmation through WhatsApp.'], ['Is pepper soup delivered hot?', 'Delivery temperature can vary by distance and traffic. Reheat before serving if needed.']],
  },
  snacks: {
    longDescription: 'Peaceful Taste snacks bring together easy-to-order Nigerian treats for customers who want something quick, neat, and satisfying.',
    bestFor: ['Office sharing', 'Children parties', 'Snack cravings', 'Small chops tables'],
    storage: 'Keep snacks covered and in a cool dry place. Reheat suitable baked items gently if needed.',
    reviewNote: 'Verified Google snack reviews will be shown once real review text is available.',
    faqs: [['Can I order assorted snack packs?', 'Yes. Assorted packs depend on available products and should be confirmed on WhatsApp.'], ['Can snacks be ordered for events?', 'Yes. Event and bulk snack orders should be placed early.']],
  },
  drinks: {
    longDescription: 'Peaceful Taste drinks are prepared for customers who want refreshing bottled options that pair well with Nigerian meals, pastries, snacks, parfait cups, and event packs.',
    bestFor: ['Meal pairings', 'Snack boxes', 'Office refreshment', 'Party drink packs'],
    storage: 'Keep drinks refrigerated after delivery. Serve chilled for best taste and avoid long exposure to heat.',
    reviewNote: 'Verified Google Business Profile drink reviews will be displayed after real review text is available.',
    faqs: [['Can I mix zobo, yoghurt and tiger nut drink in one order?', 'Yes, mix-and-match depends on active stock and can be confirmed in the shop or on WhatsApp.'], ['Are drinks delivered chilled?', 'They are prepared as chilled products and should be refrigerated immediately after delivery.']],
  },
};

const categorySeoDetails = {
  cakes: {
    details: 'This category is for customers who want a polished cake order with clear delivery planning and a simple way to ask questions before payment.',
    bestFor: ['Birthday cakes', 'Office celebrations', 'Thank-you gifts', 'Weekend family events'],
    delivery: 'Order before 6:00 PM for next-day delivery consideration. Custom cake details should be confirmed early on WhatsApp.',
  },
  drinks: {
    details: 'Choose bottled drinks for food pairings, office lunch, home refreshment, or party packs. Chilled products should be refrigerated after delivery.',
    bestFor: ['Meal pairings', 'Office refreshment', 'Party drink packs', 'Snack bundles'],
    delivery: 'Drinks are handled as chilled products and delivered next day where possible after payment confirmation.',
  },
  pastries: {
    details: 'This category is useful for quick treats, bulk snack packs, and combinations with zobo, yoghurt, tiger nut drink, or cakes.',
    bestFor: ['Office snack packs', 'Small gatherings', 'Children parties', 'Weekend treats'],
    delivery: 'Order early for next-day delivery. Bulk pastry orders should be confirmed through WhatsApp.',
  },
  parfait: {
    details: 'Parfait cups are prepared as chilled products for customers who want a fresh, neat, and light treat.',
    bestFor: ['Breakfast', 'Dessert', 'Office treats', 'Gift packs'],
    delivery: 'Keep parfait refrigerated after delivery and order before 6:00 PM for next-day planning.',
  },
  yoghurt: {
    details: 'Yoghurt works well as a chilled drink for home, offices, schools, and snack pairings.',
    bestFor: ['Home refreshment', 'Snack pairings', 'Office drink packs', 'Parfait add-ons'],
    delivery: 'Delivered chilled across supported areas. Refrigerate immediately after delivery.',
  },
  soups: {
    details: 'Soup options depend on active shop products and may include egusi, ogbono, afang, okro, white soup, and custom soup bowls confirmed through WhatsApp.',
    bestFor: ['Family meals', 'Weekend food bowls', 'Office lunch support', 'Bulk soup orders'],
    delivery: 'Order early for next-day delivery. Provide a complete address and landmark so dispatch can be planned properly.',
  },
  'rice-meals': {
    details: 'Rice orders are built around clear portions, neat packaging, and next-day delivery planning so customers can order with confidence.',
    bestFor: ['Lunch packs', 'Office food', 'Family trays', 'Small event orders'],
    delivery: 'Rice meals follow next-day delivery and may require earlier confirmation for trays, proteins, or bulk orders.',
  },
  spaghetti: {
    details: 'Spaghetti can be ordered as single packs or discussed as family/event portions through WhatsApp when available.',
    bestFor: ['Office lunch', 'Home meals', 'Children meals', 'Group orders'],
    delivery: 'Order before the delivery day and confirm special quantity requests early through WhatsApp.',
  },
  'pepper-soup': {
    details: 'Protein options and bulk quantities should be confirmed before payment so your order can be prepared correctly.',
    bestFor: ['Evening meals', 'Comfort food', 'Family bowls', 'Small gatherings'],
    delivery: 'Pepper soup follows next-day delivery. Reheat before serving if needed after rider transit.',
  },
  snacks: {
    details: 'Snack availability depends on active shop products. Bulk and assorted snack packs should be confirmed through WhatsApp.',
    bestFor: ['Office sharing', 'Children parties', 'Snack cravings', 'Small chops tables'],
    delivery: 'Order early for next-day delivery. Bulk snack orders need earlier confirmation.',
  },
};

function baseSchemas() {
  return [
    {
      '@type': 'Organization',
      name: 'Peaceful Taste',
      url: SITE_URL,
      logo: LOGO_URL,
      sameAs: ['https://www.instagram.com/_peacefultaste', 'https://www.facebook.com/PeacefulTaste007', 'https://www.tiktok.com/@peaceful.taste', 'https://wa.me/2349022621323'],
    },
    {
      '@type': 'Restaurant',
      name: 'Peaceful Taste',
      image: LOGO_URL,
      url: SITE_URL,
      telephone: '+2349022621323',
      email: 'queenofpeace323@gmail.com',
      address: {
        '@type': 'PostalAddress',
        streetAddress: 'Makogi',
        addressLocality: 'Magboro',
        addressRegion: 'Ogun State',
        addressCountry: 'NG',
      },
      areaServed: ['Lagos', 'Lekki', 'Ifo', 'Ibafo', 'Owode', 'Magboro', 'Mowe and Pakuro', 'Magboro-Akeran', 'Isheri-Olowo-Ira, Shangisha and Magodo'],
      servesCuisine: ['Nigerian', 'Cakes', 'Parfait', 'Yoghurt', 'Pastries', 'Soups', 'Rice meals'],
      priceRange: 'NGN 1200-78000',
      openingHoursSpecification: { '@type': 'OpeningHoursSpecification', dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], opens: '00:00', closes: '23:59' },
    },
    {
      '@type': 'WebSite',
      name: 'Peaceful Taste',
      url: SITE_URL,
    },
  ];
}

const trustPages = [
  ['/catering', 'Catering'],
  ['/corporate-meals', 'Corporate Meals'],
  ['/privacy-policy', 'Privacy Policy'],
  ['/terms-of-service', 'Terms of Service'],
  ['/refund-policy', 'Refund Policy'],
  ['/delivery-policy', 'Delivery Policy'],
  ['/faq', 'FAQ'],
];

const staticTrustPages = [
  {
    path: '/catering',
    title: 'Premium Catering in Magboro, Ibafo, Mowe and Lagos',
    description:
      'Plan Peaceful Taste catering for birthdays, office events, intimate gatherings, Nigerian meals, pastries, drinks, cakes and dessert tables around Magboro, Ibafo, Mowe and Lagos.',
    sections: [
      ['Premium Nigerian catering', 'Peaceful Taste supports birthdays, family gatherings, office treats, dessert tables, snacks, drinks, cakes, rice meals, soups, pastries, parfait cups, and custom event orders with careful planning.'],
      ['Service areas', 'Catering requests can be discussed for Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway communities, and selected Lagos routes depending on timing, order size, and delivery movement.'],
      ['How to request catering', 'Send your event date, location, guest count, product list, budget range, and delivery timing through WhatsApp on +234 902 262 1323 so availability can be confirmed before payment.'],
    ],
  },
  {
    path: '/corporate-meals',
    title: 'Corporate Meal Delivery and Office Food Packs',
    description:
      'Order Peaceful Taste corporate meals, office lunch packs, parfait cups, bottled drinks, pastries and snack boxes for teams around Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway and Lagos.',
    sections: [
      ['Office food planning', 'Peaceful Taste helps teams arrange rice meals, spaghetti, soups, snacks, yoghurt, zobo, tiger nut drinks, parfait cups, cakes, and pastries with next-day delivery planning.'],
      ['Better team ordering', 'Corporate orders can be grouped by quantity, product, recipient details, payment method, and delivery address so workplace food requests stay organised.'],
      ['WhatsApp support', 'Send the team size, delivery location, product list, preferred date, and any budget range through WhatsApp so Peaceful Taste can confirm availability and timing.'],
    ],
  },
  {
    path: '/delivery-policy',
    title: 'Peaceful Taste Next-Day Delivery Policy',
    description:
      'Peaceful Taste next-day delivery policy, order cut-off time, delivery areas, dispatch process, and WhatsApp support for Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway, and Lagos customers.',
    sections: [
      ['Our delivery promise', 'Peaceful Taste operates a next-day delivery model so every order can be prepared fresh, packed properly, and scheduled with care. This applies to parfait cups, bottled yoghurt, zobo, tiger nut drink, pastries, cakes, soups, rice trays, and custom food orders.'],
      ['Order cut-off time', 'Orders should be placed and paid for before 6:00 PM for next-day delivery consideration. Orders placed after 6:00 PM may move to the following delivery day, especially for cakes, bulk orders, cooked meals, soups, party trays, or items that require longer preparation.'],
      ['Delivery locations we currently support', 'We deliver across Lagos and parts of Ogun, including Lekki, Isheri-Olowo-Ira, Shangisha, Magodo, Ifo, Owode, Magboro, Magboro-Akeran, Ibafo, Mowe and Pakuro. Along the Lagos-Ibadan Expressway route, we also serve Berger, Kara, OPIC, Isheri, Warewa, the Mountain Top University and Prayer City axis, NASFAT Camp, Lotto, Mowe Bus Stop, RCCG Redemption City and Aseese. Timing and fees depend on the exact address, traffic, rider availability and order size. If your area is not listed during checkout, contact us on WhatsApp before paying to confirm the arrangement and fee.'],
      ['Magboro, Ibafo, Mowe, and Lagos delivery fees', 'Delivery fees are calculated during checkout after you select your delivery location. Magboro delivery is charged at NGN 2,500, Ibafo delivery is charged at NGN 3,000, and other available locations are shown before payment is completed.'],
      ['How our delivery process works', 'After checkout, we review the order details, confirm payment, prepare the products, package the items, and schedule dispatch. When the rider is ready, the customer may be contacted using the phone or WhatsApp number provided at checkout.'],
      ['Address information customers must provide', 'Please enter a complete delivery address, nearest landmark, recipient name, phone number, and any helpful instruction that will make the rider locate you quickly. Useful details include estate name, street name, house number, gate colour, nearby bus stop, church, school, filling station, or shop.'],
      ['How chilled drinks and parfaits are handled', 'Parfaits, yoghurt, zobo, and tiger nut drinks are prepared and handled as chilled products. Customers should receive them promptly and refrigerate them immediately after delivery.'],
      ['Cakes, pastries, and food packaging', 'Cakes, pastries, and cooked Nigerian meals are packaged to protect presentation during normal delivery movement. Cakes should be handled carefully after delivery and kept away from heat.'],
      ['Payment confirmation before dispatch', 'Orders are prepared for delivery after successful Flutterwave payment confirmation or verified bank transfer proof. If bank transfer proof is unclear, missing, or does not match the checkout amount, dispatch may be delayed.'],
      ['Missed delivery or unreachable customer', 'If the rider arrives and the recipient cannot be reached, Peaceful Taste will attempt to contact the customer using the phone number or WhatsApp details provided during checkout. Extra waiting time, redirection, or repeated delivery attempts may attract additional charges.'],
      ['WhatsApp delivery support', 'For delivery questions, address corrections, special timing, or location confirmation, contact Peaceful Taste through WhatsApp on +234 902 262 1323. Please include your name, order details, delivery location, and payment reference where necessary.'],
      ['Bulk orders, events, and special timing', 'For bulk orders, office packs, party trays, cakes, and event catering, please contact us early before the delivery date. Larger orders require more preparation time and may need a separate delivery arrangement.'],
    ],
  },
  {
    path: '/faq',
    title: 'Peaceful Taste Frequently Asked Questions',
    description:
      'Helpful answers about Peaceful Taste orders, next-day delivery, Flutterwave payment, bank transfer, receipts, cakes, parfaits, yoghurt, zobo, tiger nut drink, pastries, and Nigerian meals.',
    sections: [
      ['When should I place my order?', 'Please place your order at least one day before you need it because Peaceful Taste runs next-day deliveries. Early ordering gives us time to prepare fresh parfaits, bottled drinks, pastries, cakes, soups, rice trays, and custom food items.'],
      ['What is the order cut-off time for next-day delivery?', 'Orders should be placed and paid for before 6:00 PM for next-day delivery consideration. Orders placed after 6:00 PM may be scheduled for the following delivery day, depending on the product and delivery location.'],
      ['Do you offer same-day delivery?', 'Our standard delivery policy is next-day delivery. Same-day requests are not guaranteed and should be discussed through WhatsApp before checkout.'],
      ['What products can I order online?', 'You can order fruit parfait, cake parfait, yoghurt, zobo, tiger nut drink, puff puff, chin-chin, fish pie, meat pie, chicken pie, doughnut, shawarma, cakes, jollof rice, fried rice, coconut rice, egusi soup, ogbono soup, afang soup, okro soup, white soup, pepper soup, and other listed Peaceful Taste products.'],
      ['Where does Peaceful Taste deliver?', 'We deliver across Lagos and parts of Ogun, including Lekki, Ifo, Owode, Magboro, Ibafo, Mowe and nearby expressway communities. See the delivery policy for the full route list. If your area is not listed during checkout, contact us on WhatsApp before paying to confirm delivery and the fee.'],
      ['Do you offer food subscription packages?', 'Yes. Message Peaceful Taste on WhatsApp with your preferred meals, number of people, delivery area, and schedule. We will explain the available subscription packages and confirm a price before you commit.'],
      ['How much is delivery?', 'Delivery fee is added during checkout after you choose your delivery location. Magboro delivery is NGN 2,500, Ibafo delivery is NGN 3,000, and other delivery areas show their own fee before you pay.'],
      ['What payment methods do you accept?', 'Peaceful Taste accepts Flutterwave checkout and direct bank transfer. Flutterwave payments are verified through the payment process, while bank transfers require clear proof of payment.'],
      ['When do I receive my order number?', 'An order number is assigned after payment is successfully confirmed. This helps avoid unpaid or incomplete orders entering the confirmed order records.'],
      ['Will I receive a receipt?', 'Yes. Customers should receive an order receipt with the order items, customer details, delivery location, delivery address, payment information, tax, delivery fee, and total amount.'],
      ['Can I order through WhatsApp instead of the website?', 'Yes. You can use the WhatsApp button on the announcement bar, product pages, or floating chat button to ask questions or place a quick order.'],
      ['Can I request a flavour, portion, or packaging option that is not listed?', 'Yes. Contact Peaceful Taste on WhatsApp before checkout to discuss available flavours, portions, packaging, or event presentation. Custom requests depend on ingredients, preparation time, order quantity, and delivery timing.'],
      ['Do you make cakes for birthdays and events?', 'Yes. Peaceful Taste offers celebration cakes and custom cake requests. Cake orders should be placed early because baking, decorating, packaging, and delivery planning require enough time.'],
      ['How should I store parfaits, yoghurt, zobo, and tiger nut drink?', 'Chilled products should be refrigerated as soon as they are received. Parfaits and bottled drinks should not be left in heat or direct sunlight.'],
      ['How can I contact Peaceful Taste for support?', 'You can contact Peaceful Taste through WhatsApp on +234 902 262 1323 or by using the WhatsApp buttons on the website. For faster help, send your name, order details, delivery address, and payment reference if you have already paid.'],
      ['Do you accept bulk orders and catering requests?', 'Yes. Bulk orders, party packs, office snacks, food trays, drinks, and catering requests can be discussed through WhatsApp.'],
      ['What if I enter the wrong delivery address?', 'Contact Peaceful Taste immediately through WhatsApp if your delivery address is wrong. Address changes may not be possible after dispatch.'],
    ],
  },
];

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatNaira(amount) {
  return `NGN ${new Intl.NumberFormat('en-NG', { maximumFractionDigits: 0 }).format(amount)}`;
}

function layout({ title, description, path: routePath, body, schema, image = LOGO_URL, ogType = 'website' }) {
  const url = `${SITE_URL}${routePath}`;
  const jsonLd = serializeJsonLd(schema);
  return `<!doctype html>
<html lang="en-NG">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} | Peaceful Taste</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta name="robots" content="index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1" />
  <meta name="google-site-verification" content="${GOOGLE_SITE_VERIFICATION}" />
  <meta name="google-adsense-account" content="${ADSENSE_CLIENT}" />
  <link rel="canonical" href="${url}" />
  <meta property="og:title" content="${escapeHtml(title)} | Peaceful Taste" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${url}" />
  <meta property="og:type" content="${escapeHtml(ogType)}" />
  <meta property="og:locale" content="en_NG" />
  <meta property="og:image" content="${escapeHtml(image)}" />
  <meta property="og:image:alt" content="${escapeHtml(title)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)} | Peaceful Taste" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  <meta name="twitter:image" content="${escapeHtml(image)}" />
  <meta name="theme-color" content="#0f1419" />
  <link rel="manifest" href="/manifest.json" />
  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
  <link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32" />
  <link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180" />
  <link rel="preconnect" href="https://res.cloudinary.com" crossorigin />
  <link rel="preconnect" href="https://d2xsxph8kpxj0f.cloudfront.net" crossorigin />
  <link rel="preload" as="font" type="font/woff2" href="/fonts/poppins-400-latin.woff2" crossorigin />
  <link rel="preload" as="font" type="font/woff2" href="/fonts/playfair-display-latin.woff2" crossorigin />
  <script async fetchpriority="low" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${ADSENSE_CLIENT}" crossorigin="anonymous"></script>
  <script type="application/ld+json">${jsonLd}</script>
  <style>
    body{margin:0;background:#0f1419;color:#f5efe5;font-family:Arial,sans-serif;line-height:1.65}main{max-width:1120px;margin:0 auto;padding:32px 18px 56px}.topnav,.footerlinks{max-width:1120px;margin:0 auto;padding:16px 18px;display:flex;gap:14px;flex-wrap:wrap}.topnav{border-bottom:1px solid rgba(214,169,109,.18)}.footerlinks{border-top:1px solid rgba(214,169,109,.18)}.hero,.card{background:linear-gradient(180deg,#151c21,#0d1214);border:1px solid rgba(214,169,109,.18);border-radius:28px;padding:28px;margin:18px 0;box-shadow:0 20px 44px rgba(0,0,0,.26)}a{color:#d6a96d}.cta{display:inline-block;background:#d6a96d;color:#0d1214;border-radius:999px;padding:12px 18px;font-weight:700;text-decoration:none;margin-right:10px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:16px}.price{color:#d6a96d;font-weight:800}.muted{color:#b9c4bd}img{max-width:100%;height:auto;border-radius:20px}h1{font-size:clamp(2rem,6vw,4rem);line-height:1.05}h2{font-size:1.5rem}.notice{font-size:.8rem;letter-spacing:.12em;text-transform:uppercase;color:#d6a96d}
  </style>
  ${appAssetTags}
</head>
<body>
  <div id="root">
    <nav class="topnav" aria-label="Priority pages"><a href="/">Home</a><a href="/shop">Shop</a><a href="/blog">Food Blog</a><a href="/delivery-policy">Delivery Policy</a><a href="/faq">FAQ</a></nav>
    <main>
      ${body}
    </main>
    <footer class="footerlinks"><a href="/shop">Shop Peaceful Taste</a><a href="/blog">Read the Food Blog</a><a href="/products/fruit-parfait">Fruit Parfait</a><a href="/products/yoghurt">Yoghurt</a><a href="/products/zobo">Zobo</a><a href="/contact">Contact</a></footer>
  </div>
</body>
</html>`;
}

function writePage(routePath, html) {
  const dir = path.join(OUTPUT_DIR, routePath.replace(/^\//, ''));
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'index.html'), html);
}

function productPage(product) {
  const related = product.related.map((slug) => products.find((item) => item.slug === slug)).filter(Boolean);
  const details = productSeoDetails[product.slug] ?? productSeoDetails.zobo;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      ...baseSchemas(),
      { '@type': 'Product', name: product.name, image: LOGO_URL, description: details.longDescription, brand: { '@type': 'Brand', name: 'Peaceful Taste' }, offers: { '@type': 'Offer', priceCurrency: 'NGN', price: product.price, availability: 'https://schema.org/InStock', url: `${SITE_URL}/products/${product.slug}` } },
      { '@type': 'FAQPage', mainEntity: details.faqs.map(([question, answer]) => ({ '@type': 'Question', name: question, acceptedAnswer: { '@type': 'Answer', text: answer } })) },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL }, { '@type': 'ListItem', position: 2, name: product.categoryName, item: `${SITE_URL}/${product.categorySlug}` }, { '@type': 'ListItem', position: 3, name: product.name, item: `${SITE_URL}/products/${product.slug}` }] },
    ],
  };
  return layout({
    title: `${product.name} Nigerian Food Delivery`,
    description: product.description,
    path: `/products/${product.slug}`,
    schema,
    body: `<section class="hero"><p class="notice">Peaceful Taste Product</p><h1>${escapeHtml(product.name)}</h1><p class="price">From ${formatNaira(product.price)}</p><p class="muted">${escapeHtml(details.longDescription)}</p><p><a class="cta" href="/shop">Order from Shop</a><a class="cta" href="/blog">Read Food Guides</a><a class="cta" href="${WHATSAPP_URL}">Order on WhatsApp</a></p></section><section class="card"><h2>Ingredients</h2><ul>${product.ingredients.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul></section><section class="card"><h2>Best For</h2><ul>${details.bestFor.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul></section><section class="card"><h2>Storage and Freshness Notes</h2><p class="muted">${escapeHtml(details.storage)}</p></section><section class="card"><h2>Delivery Information</h2><p class="muted">All deliveries are next-day deliveries across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway areas, and selected Lagos routes. Please place orders before 6:00 PM where possible.</p></section><section class="card"><h2>Google Business Profile Reviews</h2><div class="grid">${reviewCards()}</div></section><section class="card"><h2>Product FAQ</h2>${details.faqs.map(([question, answer]) => `<h3>${escapeHtml(question)}</h3><p class="muted">${escapeHtml(answer)}</p>`).join('')}</section><section class="card"><h2>Related Products</h2><div class="grid">${related.map((item) => `<article><h3><a href="/products/${item.slug}">${escapeHtml(item.name)}</a></h3><p class="price">From ${formatNaira(item.price)}</p></article>`).join('')}</div></section><section class="card"><h2>Related Recipes and Food Guides</h2><p class="muted">Read Peaceful Taste food guides for product pairing, storage, next-day delivery planning, and Nigerian food culture.</p><p><a href="/blog">Visit the Peaceful Taste Food Blog</a></p></section>`,
  });
}

function categoryPage(category) {
  const categoryProducts = category.productSlugs.map((slug) => products.find((item) => item.slug === slug)).filter(Boolean);
  const details = categorySeoDetails[category.slug] ?? categorySeoDetails.drinks;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      ...baseSchemas(),
      { '@type': 'CollectionPage', name: category.title, description: category.description, url: `${SITE_URL}/${category.slug}` },
      { '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL }, { '@type': 'ListItem', position: 2, name: category.title, item: `${SITE_URL}/${category.slug}` }] },
    ],
  };
  return layout({
    title: category.title,
    description: category.description,
    path: `/${category.slug}`,
    schema,
    body: `<section class="hero"><p class="notice">Peaceful Taste Category</p><h1>${escapeHtml(category.title)}</h1><p class="muted">${escapeHtml(category.description)}</p><p class="muted">${escapeHtml(details.details)}</p><p><a class="cta" href="/shop">Shop All Products</a><a class="cta" href="/blog">Read Food Guides</a><a class="cta" href="${WHATSAPP_URL}">Order on WhatsApp</a></p></section><section class="card"><h2>Best For</h2><ul>${details.bestFor.map((item) => `<li>${escapeHtml(item)}</li>`).join('')}</ul></section><section class="card"><h2>Products</h2><div class="grid">${categoryProducts.map((item) => `<article><h3><a href="/products/${item.slug}">${escapeHtml(item.name)}</a></h3><p class="muted">${escapeHtml(item.description)}</p><p class="price">From ${formatNaira(item.price)}</p></article>`).join('')}</div></section><section class="card"><h2>Local Delivery</h2><p class="muted">${escapeHtml(details.delivery)} Peaceful Taste serves Nigerian food, drinks, cakes, parfaits, yoghurt, and pastries with next-day delivery support across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.</p></section><section class="card"><h2>Google Business Profile Reviews</h2><div class="grid">${reviewCards()}</div></section>`,
  });
}

function trustPage(page) {
  const schema = page.path === '/faq'
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: page.sections.map(([question, answer]) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      }
    : {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: page.title,
        description: page.description,
        url: `${SITE_URL}${page.path}`,
      };

  return layout({
    title: page.title,
    description: page.description,
    path: page.path,
    schema,
    body: `<section class="hero"><p class="notice">Peaceful Taste Policy</p><h1>${escapeHtml(page.title)}</h1><p class="muted">${escapeHtml(page.description)}</p><p><a class="cta" href="/shop">Shop Products</a><a class="cta" href="/blog">Read Food Blog</a><a class="cta" href="${WHATSAPP_URL}">Ask on WhatsApp</a></p></section>${page.sections.map(([title, body]) => `<section class="card"><h2>${escapeHtml(title)}</h2><p class="muted">${escapeHtml(body)}</p></section>`).join('')}`,
  });
}

function blogPage() {
  const articleCards = publishedArticles.length
    ? `<section class="card"><h2>Latest Peaceful Taste articles</h2><div class="grid">${publishedArticles.map((article) => `<article><h3><a href="/blog/${escapeHtml(article.slug)}">${escapeHtml(article.title)}</a></h3><p class="muted">${escapeHtml(article.excerpt)}</p><p class="notice">${escapeHtml(article.category || 'Food and lifestyle')}</p></article>`).join('')}</div></section>`
    : '';
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      ...baseSchemas(),
      {
        '@type': 'Blog',
        name: 'Peaceful Taste Food Blog',
        description: 'Food tips, Nigerian snack pairings, next-day delivery guidance, and Peaceful Taste product education for Magboro, Arepo, Ibafo, Mowe, and Lagos customers.',
        url: `${SITE_URL}/blog`,
        blogPost: publishedArticles.map((article) => ({
          '@type': 'BlogPosting',
          headline: article.title,
          description: article.excerpt,
          url: `${SITE_URL}/blog/${article.slug}`,
          datePublished: article.publishedAt,
          dateModified: article.updatedAt,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Food Blog', item: `${SITE_URL}/blog` },
        ],
      },
    ],
  };

  return layout({
    title: 'Peaceful Taste Food Blog',
    description: 'Read Peaceful Taste food tips, next-day delivery guides, Nigerian snack pairings, parfait ideas, drink guides, and local food updates.',
    path: '/blog',
    schema,
    body: `<section class="hero"><p class="notice">Peaceful Taste Blog</p><h1>Food tips, delivery guides, and Nigerian treats worth ordering early.</h1><p class="muted">Read helpful content about fruit parfait, yoghurt, zobo, tiger nut drink, pastries, puff puff, cakes, and next-day food delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.</p><p><a class="cta" href="/shop">Shop Products</a><a class="cta" href="${WHATSAPP_URL}">Order on WhatsApp</a></p></section>${articleCards}<section class="card"><h2>Popular Food Guides</h2><div class="grid"><article><h3>How Peaceful Taste Next-Day Delivery Works</h3><p class="muted">Learn when to order and how delivery works for chilled drinks, parfaits, cakes, pastries, and Nigerian meals.</p></article><article><h3>Best Nigerian Snacks to Pair With Zobo and Yoghurt</h3><p class="muted">Pair puff puff, pastries, chin-chin, and parfait cups with chilled Nigerian drinks.</p></article></div></section><section class="card"><h2>Featured Peaceful Taste Products</h2><div class="grid">${products.slice(0, 6).map((item) => `<article><h3><a href="/products/${item.slug}">${escapeHtml(item.name)}</a></h3><p class="muted">${escapeHtml(item.description)}</p></article>`).join('')}</div></section><section class="card"><h2>Helpful ordering notes</h2><p class="muted">Use these guides to plan meals, choose chilled drinks, store products safely, and place orders early for delivery within 12 to 24 hours after payment.</p></section>`,
  });
}

function cleanArticleLine(value) {
  return escapeHtml(String(value || '').replace(/\*\*|__|`/g, '').trim());
}

function renderArticleContent(content) {
  return String(content || '')
    .split(/\r?\n/)
    .map((rawLine) => {
      const line = rawLine.trim();
      if (!line) return '';
      const heading = line.match(/^(#{1,3})\s+(.+)$/);
      if (heading) {
        const level = heading[1].length >= 3 ? 'h3' : 'h2';
        return `<${level}>${cleanArticleLine(heading[2])}</${level}>`;
      }
      const image = line.match(/^!\[(.*?)\]\((https:\/\/[^)\s]+)\)$/i);
      if (image) {
        const [alt, caption] = image[1].split('|').map((value) => value.trim());
        return `<figure><img src="${escapeHtml(image[2])}" alt="${escapeHtml(alt || 'Peaceful Taste food article image')}" loading="lazy" decoding="async" />${caption ? `<figcaption class="muted">${escapeHtml(caption)}</figcaption>` : ''}</figure>`;
      }
      const listItem = line.match(/^(?:[-*]|\d+[.)])\s+(.+)$/);
      if (listItem) return `<p class="muted">&#8226; ${cleanArticleLine(listItem[1])}</p>`;
      const quote = line.match(/^>\s+(.+)$/);
      if (quote) return `<blockquote class="card">${cleanArticleLine(quote[1])}</blockquote>`;
      return `<p class="muted">${cleanArticleLine(line)}</p>`;
    })
    .join('');
}

function blogArticlePage(article) {
  const routePath = `/blog/${article.slug}`;
  const description = article.metaDescription || article.excerpt;
  const image = /^https:\/\//i.test(String(article.featuredImage || '')) ? article.featuredImage : LOGO_URL;
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      ...baseSchemas(),
      {
        '@type': 'BlogPosting',
        headline: article.title,
        description,
        image,
        url: `${SITE_URL}${routePath}`,
        mainEntityOfPage: `${SITE_URL}${routePath}`,
        datePublished: article.publishedAt,
        dateModified: article.updatedAt,
        author: { '@type': 'Organization', name: 'Peaceful Taste', url: SITE_URL },
        publisher: { '@type': 'Organization', name: 'Peaceful Taste', logo: { '@type': 'ImageObject', url: LOGO_URL } },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Food Blog', item: `${SITE_URL}/blog` },
          { '@type': 'ListItem', position: 3, name: article.title, item: `${SITE_URL}${routePath}` },
        ],
      },
    ],
  };

  return layout({
    title: article.title,
    description,
    path: routePath,
    schema,
    image,
    ogType: 'article',
    body: `<article><section class="hero"><p class="notice">${escapeHtml(article.category || 'Peaceful Taste Food Blog')}</p><h1>${escapeHtml(article.title)}</h1><p class="muted">${escapeHtml(article.excerpt)}</p>${image !== LOGO_URL ? `<figure><img src="${escapeHtml(image)}" alt="${escapeHtml(publicArticleTitle(article.imageAltText || article.title))}" width="1200" height="675" decoding="async" /></figure>` : ''}<p><a class="cta" href="/blog">More Food Guides</a><a class="cta" href="/shop">Shop Products</a></p></section><section class="card">${renderArticleContent(article.content)}</section><section class="card"><h2>Related Peaceful Taste products</h2><div class="grid">${products.slice(0, 6).map((product) => `<article><h3><a href="/products/${product.slug}">${escapeHtml(product.name)}</a></h3><p class="muted">${escapeHtml(product.description)}</p></article>`).join('')}</div></section></article>`,
  });
}

function homePage() {
  const homeFaqs = [
    ['How quickly does Peaceful Taste deliver?', 'Paid orders are prepared for delivery within 12 to 24 hours. Please order early so preparation and rider movement can be planned properly.'],
    ['Where does Peaceful Taste deliver?', 'We serve Lagos through Arepo, Magboro, and Ibafo to Mowe. Contact us on WhatsApp if your exact area is not listed at checkout.'],
    ['How can I pay?', 'Customers can use verified Flutterwave hosted checkout or direct bank transfer with proof of payment.'],
  ];
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      ...baseSchemas(),
      {
        '@type': 'WebPage',
        name: 'Peaceful Taste Nigerian Food Delivery',
        description: 'Order Nigerian meals, cakes, fruit parfait, yoghurt, drinks, pastries, soups, snacks, catering, and corporate meals from Peaceful Taste.',
        url: SITE_URL,
      },
      {
        '@type': 'ItemList',
        name: 'Peaceful Taste food categories',
        numberOfItems: categories.length,
        itemListElement: categories.map((category, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: category.title,
          url: `${SITE_URL}/${category.slug}`,
        })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: homeFaqs.map(([question, answer]) => ({
          '@type': 'Question',
          name: question,
          acceptedAnswer: { '@type': 'Answer', text: answer },
        })),
      },
    ],
  };

  return layout({
    title: 'Nigerian Food Delivery, Cakes, Parfait and Catering',
    description: 'Order fresh Nigerian meals, cakes, fruit parfait, yoghurt, zobo, tiger nut drinks, pastries, soups, snacks, catering, and corporate meals from Peaceful Taste.',
    path: '',
    schema,
    body: `<section class="hero"><p class="notice">Peaceful Taste Nigerian Food Delivery</p><h1>Fresh Nigerian food and treats, prepared with care and delivered reliably.</h1><p class="muted">Order meals, cakes, fruit parfait, yoghurt, drinks, pastries, soups, snacks, catering, and corporate meal packs from Lagos through Arepo, Magboro and Ibafo to Mowe. Ask us on WhatsApp about subscription packages.</p><p><a class="cta" href="/shop">Shop the Menu</a><a class="cta" href="/blog">Read Food Guides</a><a class="cta" href="${WHATSAPP_URL}">Order on WhatsApp</a></p></section><section class="card"><h2>Browse food categories</h2><div class="grid">${categories.map((category) => `<article><h3><a href="/${category.slug}">${escapeHtml(category.title)}</a></h3><p class="muted">${escapeHtml(category.description)}</p></article>`).join('')}</div></section><section class="card"><h2>Customer favourites</h2><div class="grid">${products.slice(0, 8).map((product) => `<article><h3><a href="/products/${product.slug}">${escapeHtml(product.name)}</a></h3><p class="muted">${escapeHtml(product.description)}</p><p class="price">From ${formatNaira(product.price)}</p></article>`).join('')}</div><p><a href="/shop">See all available products and current prices</a></p></section><section class="card"><h2>Delivery and secure payment</h2><p class="muted">Paid orders are prepared for delivery within 12 to 24 hours. Delivery fees are calculated only after you select a supported location. Flutterwave payments are confirmed server-side, while bank-transfer orders require a clear payment receipt.</p><p><a href="/delivery-policy">Read the delivery policy</a> · <a href="/faq">Read ordering FAQs</a></p></section><section class="card"><h2>What customers say</h2><div class="grid">${reviewCards()}</div></section><section class="card"><h2>Food ordering questions</h2>${homeFaqs.map(([question, answer]) => `<h3>${escapeHtml(question)}</h3><p class="muted">${escapeHtml(answer)}</p>`).join('')}</section><section class="card"><h2>About Peaceful Taste</h2><p class="muted">Peaceful Taste prepares Nigerian food, drinks, desserts, cakes, and catering orders with clear pricing, careful packaging, and direct customer support.</p><p><a href="/about">Learn about Peaceful Taste</a> · <a href="/contact">Contact the business</a> · <a href="/catering">Explore catering</a> · <a href="/corporate-meals">Plan corporate meals</a></p></section>`,
  });
}

function shopPage() {
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      ...baseSchemas(),
      {
        '@type': 'CollectionPage',
        name: 'Peaceful Taste Online Shop',
        description: 'Shop freshly prepared Nigerian meals, cakes, parfait, yoghurt, drinks, pastries, soups, rice meals, and snacks for local delivery.',
        url: `${SITE_URL}/shop`,
      },
      {
        '@type': 'ItemList',
        name: 'Peaceful Taste product categories',
        numberOfItems: products.length,
        itemListElement: products.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: product.name,
          url: `${SITE_URL}/products/${product.slug}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
          { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE_URL}/shop` },
        ],
      },
    ],
  };

  return layout({
    title: 'Order Nigerian Food, Cakes, Parfait and Drinks',
    description: 'Shop Peaceful Taste Nigerian meals, cakes, fruit parfait, yoghurt, zobo, tiger nut drinks, pastries, soups, rice meals, and snacks for delivery around Magboro, Ibafo, Mowe, and selected Lagos routes.',
    path: '/shop',
    schema,
    body: `<section class="hero"><p class="notice">Peaceful Taste Shop</p><h1>Fresh Nigerian food, desserts, drinks, and snacks in one place.</h1><p class="muted">Browse current Peaceful Taste products with clear prices, portions, delivery planning, secure Flutterwave checkout, and direct bank transfer.</p><p><a class="cta" href="${WHATSAPP_URL}">Ask on WhatsApp</a><a class="cta" href="/delivery-policy">Delivery Information</a></p></section><section class="card"><h2>Popular product categories</h2><div class="grid">${categories.map((category) => `<article><h3><a href="/${category.slug}">${escapeHtml(category.title)}</a></h3><p class="muted">${escapeHtml(category.description)}</p></article>`).join('')}</div></section><section class="card"><h2>Featured products</h2><div class="grid">${products.map((product) => `<article><h3><a href="/products/${product.slug}">${escapeHtml(product.name)}</a></h3><p class="muted">${escapeHtml(product.description)}</p><p class="price">From ${formatNaira(product.price)}</p></article>`).join('')}</div></section><section class="card"><h2>Delivery and payment</h2><p class="muted">Orders are prepared for delivery within 12 to 24 hours after payment. Delivery fees are calculated after a valid delivery location is selected. Flutterwave payments are verified server-side, and bank transfer proof can be uploaded securely during checkout.</p></section>`,
  });
}

const supportingPages = [
  ['/services', 'Food Delivery and Catering Services', 'Explore Peaceful Taste Nigerian food delivery, cakes, dessert cups, drinks, event catering, private chef, and corporate meal services.'],
  ['/about', 'About Peaceful Taste', 'Learn about Peaceful Taste, a Nigerian food, drinks, desserts, cakes, and catering business serving Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.'],
  ['/contact', 'Contact Peaceful Taste', 'Contact Peaceful Taste for Nigerian food orders, cakes, parfait, yoghurt, pastries, catering, delivery support, and WhatsApp enquiries.'],
  ['/social', 'Peaceful Taste Food Gallery and Social Updates', 'See Peaceful Taste product highlights, customer favourites, food presentation, social media updates, and ordering links.'],
  ['/privacy-policy', 'Privacy and Cookie Policy', 'Read how Peaceful Taste handles customer order details, essential cookies, payment references, communication information, and website data.'],
  ['/terms-of-service', 'Terms of Service', 'Read the Peaceful Taste ordering, payment, delivery, product availability, customer responsibility, and website terms.'],
  ['/refund-policy', 'Refund and Order Resolution Policy', 'Read the Peaceful Taste refund, cancellation, payment verification, damaged order, and customer support policy.'],
];

function supportingPage([routePath, title, description]) {
  return layout({
    title,
    description,
    path: routePath,
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        ...baseSchemas(),
        { '@type': 'WebPage', name: title, description, url: `${SITE_URL}${routePath}` },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            { '@type': 'ListItem', position: 1, name: 'Home', item: SITE_URL },
            { '@type': 'ListItem', position: 2, name: title, item: `${SITE_URL}${routePath}` },
          ],
        },
      ],
    },
    body: `<section class="hero"><p class="notice">Peaceful Taste</p><h1>${escapeHtml(title)}</h1><p class="muted">${escapeHtml(description)}</p><p><a class="cta" href="/shop">Visit the Shop</a><a class="cta" href="/blog">Read Food Guides</a><a class="cta" href="${WHATSAPP_URL}">Contact on WhatsApp</a></p></section>`,
  });
}

writePage('/', homePage());
writePage('/shop', shopPage());

for (const page of supportingPages) {
  writePage(page[0], supportingPage(page));
}

for (const product of products) {
  writePage(`/products/${product.slug}`, productPage(product));
}

for (const category of categories) {
  writePage(`/${category.slug}`, categoryPage(category));
}

for (const page of staticTrustPages) {
  writePage(page.path, trustPage(page));
}

writePage('/blog', blogPage());

for (const article of publishedArticles) {
  writePage(`/blog/${article.slug}`, blogArticlePage(article));
}

const urls = [
  ['/', 'weekly', '1.0'],
  ['/shop', 'daily', '0.95'],
  ['/blog', 'daily', '0.95'],
  ['/services', 'weekly', '0.8'],
  ['/about', 'monthly', '0.7'],
  ['/contact', 'monthly', '0.8'],
  ['/social', 'weekly', '0.6'],
  ...categories.map((item) => [`/${item.slug}`, 'weekly', '0.85']),
  ...products.map((item) => [`/products/${item.slug}`, 'weekly', '0.8']),
  ...trustPages.map(([url]) => [url, 'monthly', '0.55']),
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([url, changefreq, priority]) => `  <url><loc>${SITE_URL}${url}</loc><lastmod>${today}</lastmod><changefreq>${changefreq}</changefreq><priority>${priority}</priority></url>`).join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(OUTPUT_DIR, 'sitemap.xml'), sitemap);

const robots = `User-agent: *
Allow: /
Allow: /api/blog-sitemap.xml
Disallow: /admin
Disallow: /api/

Sitemap: ${SITE_URL}/sitemap.xml
Sitemap: ${SITE_URL}/api/blog-sitemap.xml
`;
fs.writeFileSync(path.join(OUTPUT_DIR, 'robots.txt'), robots);

console.log(`Generated the homepage, ${products.length} product SEO pages, ${categories.length} category SEO pages, ${publishedArticles.length} blog article pages, ${supportingPages.length + staticTrustPages.length} supporting SEO pages, sitemap.xml, and robots.txt.`);
