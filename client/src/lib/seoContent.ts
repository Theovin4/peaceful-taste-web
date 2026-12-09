export const SITE_URL = 'https://peacefultaste.vercel.app';
export const LOGO_URL = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663417086272/fTUGaCUm9YQhQkvWWi8FLU/peaceful-taste-logo_09e2b0c8.jpg';
import { PEACEFUL_TASTE_CONTACT } from '@shared/orderReceipt';
export const WHATSAPP_URL = 'https://wa.me/2349022621323?text=Hello%20Peaceful%20Taste%2C%20I%20would%20like%20to%20place%20an%20order.';

export const businessProfile = {
  name: 'Peaceful Taste',
  phone: '+234 902 262 1323',
  phoneLink: '+2349022621323',
  email: 'queenofpeace323@gmail.com',
  website: SITE_URL,
  address: PEACEFUL_TASTE_CONTACT.address,
  areas: ['Lagos', 'Lekki', 'Ifo', 'Ibafo', 'Owode', 'Magboro', 'Mowe and Pakuro', 'Magboro-Akeran', 'Isheri-Olowo-Ira, Shangisha and Magodo'],
  categories: ['Restaurant', 'Catering food and drink supplier', 'Food delivery', 'Cakes', 'Parfait', 'Yoghurt', 'Nigerian meals', 'Drinks', 'Pastries'],
  hours: ['Open 24 hours daily for online orders and enquiries; deliveries are next day'],
  socialLinks: ['https://www.instagram.com/_peacefultaste', 'https://www.facebook.com/PeacefulTaste007', 'https://www.tiktok.com/@peaceful.taste'],
};

export const googleReviews = [
  {
    name: 'Sarah Winter',
    rating: 5,
    source: 'Google Business Profile',
    text: 'Delightful taste and quick delivery. I give it a 100.',
  },
  {
    name: 'Nwafor Ugochukwu Emmanuel',
    rating: 5,
    source: 'Google Business Profile',
    text: 'Taste and see how refreshing this can be. Great food and amazing service!',
  },
  {
    name: 'Louise Anne',
    rating: 5,
    source: 'Google Business Profile',
    text: 'The best so far.. lovely taste',
  },
  {
    name: 'x-boyz ijeoma',
    rating: 4,
    source: 'Google Business Profile',
    text: 'I ordered online and received my food neatly packed, and I received it on time.',
  },
  {
    name: 'Vincent Augustine Junior',
    rating: 5,
    source: 'Google Business Profile',
    text: "Her culinary experience is to die for, I'll definitely be ordering more.",
  },
];

export type SeoProduct = {
  slug: string;
  name: string;
  categorySlug: string;
  categoryName: string;
  price: number;
  image: string;
  alt: string;
  seoTitle?: string;
  metaDescription?: string;
  sizes?: string[];
  description: string;
  longDescription: string;
  ingredients: string[];
  bestFor: string[];
  storage: string;
  delivery: string;
  reviewNote: string;
  faqs: Array<{ question: string; answer: string }>;
  related: string[];
};

export type SeoCategory = {
  slug: string;
  name: string;
  title: string;
  description: string;
  intro: string;
  details: string;
  bestFor: string[];
  delivery: string;
  productSlugs: string[];
};

export const seoProducts: SeoProduct[] = [
  {
    slug: 'cakes',
    name: 'Cakes',
    categorySlug: 'cakes',
    categoryName: 'Cakes',
    price: 45000,
    image: LOGO_URL,
    alt: 'Peaceful Taste celebration cake for Lagos, Magboro, Arepo, Ibafo, and Mowe delivery',
    sizes: ['Custom cake sizes by request', 'Birthday and celebration cakes', 'Event cakes confirmed on WhatsApp'],
    description: 'Premium celebration cakes for birthdays, office treats, intimate events, and Lagos gifting.',
    longDescription: 'Peaceful Taste cakes are made for customers who want a neat, premium celebration cake without a stressful ordering process. They work well for birthdays, office surprises, small family gatherings, appreciation gifts, and weekend events around Magboro, Arepo, Ibafo, Mowe, and selected Lagos routes. Each cake order is prepared with attention to finish, transport, and customer presentation.',
    ingredients: ['Cake sponge', 'Buttercream or cream cheese frosting', 'Sugar', 'Eggs', 'Flour', 'Flavouring'],
    bestFor: ['Birthday surprises', 'Office celebrations', 'Family gifting', 'Small event dessert tables'],
    storage: 'Keep cakes in a cool place and refrigerate if they will not be served soon. Avoid direct sunlight, hot cars, and rough handling after delivery.',
    delivery: 'Cake orders are best placed before 6:00 PM for next-day delivery consideration. Delivery is available to Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway communities, and selected Lagos routes.',
    reviewNote: 'Customer reviews will appear here as verified cake orders are collected. Until then, Peaceful Taste only displays honest product guidance and real order information.',
    faqs: [
      { question: 'How early should I order a cake?', answer: 'Order at least one day ahead. Larger cakes, weekend orders, and custom requests should be discussed earlier on WhatsApp.' },
      { question: 'Can I request a custom cake?', answer: 'Yes. Send the size, flavour, colour idea, date, and delivery location through WhatsApp so availability can be confirmed.' },
    ],
    related: ['fruit-parfait', 'pastries', 'puff-puff'],
  },
  {
    slug: 'fruit-parfait',
    name: 'Fruit Parfait',
    categorySlug: 'parfait',
    categoryName: 'Parfait',
    price: 3000,
    image: LOGO_URL,
    alt: 'Peaceful Taste fruit parfait cup with yoghurt, fruit, and granola',
    sizes: ['Small cups where available', 'Large cups where available', 'Bulk parfait cups by WhatsApp confirmation'],
    description: 'Chilled fruit parfait layered with creamy yoghurt, crunchy granola, and fresh fruit notes.',
    longDescription: 'Peaceful Taste fruit parfait is a chilled cup made for breakfast, dessert, office refreshment, gifting, and light snacking. It is designed for customers who want something fresh, neat, and easy to enjoy without heavy food. The layered cup format keeps the parfait presentable for delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
    ingredients: ['Yoghurt', 'Granola', 'Fruit toppings', 'Honey or sweetener'],
    bestFor: ['Breakfast cups', 'Office snacks', 'Dessert after meals', 'Light gifting'],
    storage: 'Keep refrigerated immediately after delivery. For best freshness, consume chilled and avoid leaving the cup in heat or direct sunlight.',
    delivery: 'Prepared chilled for next-day delivery. Please place orders before 6:00 PM where possible so cups can be prepared and dispatched properly.',
    reviewNote: 'Verified parfait customer comments will be added here as reviews are collected from real orders.',
    faqs: [
      { question: 'Is the parfait delivered cold?', answer: 'It is prepared as a chilled product and should be refrigerated after delivery to maintain freshness.' },
      { question: 'Can I order parfait in bulk?', answer: 'Yes. Bulk parfait cups for offices, birthdays, and small events should be discussed early on WhatsApp.' },
    ],
    related: ['yoghurt', 'zobo', 'tiger-nut-drink'],
  },
  {
    slug: 'yoghurt',
    name: 'Yoghurt',
    categorySlug: 'yoghurt',
    categoryName: 'Yoghurt',
    price: 2500,
    image: LOGO_URL,
    alt: 'Peaceful Taste bottled yoghurt for chilled Nigerian drink delivery',
    sizes: ['30cl and 35cl bottles where available', 'Bulk bottles by request', 'Event drink packs by WhatsApp confirmation'],
    description: 'Smooth bottled yoghurt made for chilled delivery, office refreshment, home orders, and event packs.',
    longDescription: 'Peaceful Taste yoghurt is bottled for customers who want a smooth chilled drink that pairs well with snacks, pastries, parfait cups, and light meals. It is useful for home stocking, office refreshment, school packs, and small event drink tables. The product is planned around next-day delivery so it can be prepared, chilled, and handled with care.',
    ingredients: ['Milk', 'Starter culture', 'Sugar or sweetener', 'Natural flavouring where selected'],
    bestFor: ['Office refreshment', 'Snack pairings', 'Home fridge stocking', 'Small event drink packs'],
    storage: 'Keep refrigerated and consume chilled. Do not leave bottled yoghurt in hot spaces for long periods.',
    delivery: 'Delivered chilled by next-day delivery to Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos locations.',
    reviewNote: 'Yoghurt reviews will be displayed after verified customer feedback is available.',
    faqs: [
      { question: 'Should I refrigerate the yoghurt?', answer: 'Yes. Refrigerate immediately after delivery and consume chilled.' },
      { question: 'Can yoghurt be ordered with pastries?', answer: 'Yes. It pairs well with pastries, puff puff, chin-chin, and parfait orders.' },
    ],
    related: ['fruit-parfait', 'zobo', 'tiger-nut-drink'],
  },
  {
    slug: 'tiger-nut-drink',
    name: 'Tiger Nut Drink',
    categorySlug: 'drinks',
    categoryName: 'Drinks',
    price: 1700,
    image: LOGO_URL,
    alt: 'Peaceful Taste bottled tiger nut drink for Lagos-Ibadan Expressway delivery',
    sizes: ['30cl and 35cl bottles where available', 'Bulk bottles by request', 'Event drink packs by WhatsApp confirmation'],
    description: 'Creamy Nigerian tiger nut drink with a rich local taste profile, bottled for chilled delivery.',
    longDescription: 'Peaceful Taste tiger nut drink is prepared for customers who enjoy a creamy local Nigerian drink with a fuller feel than light soft drinks. It is suitable for food pairings, snack packs, family orders, and event refreshment. Orders are handled with freshness in mind and should be kept chilled after delivery.',
    ingredients: ['Tiger nuts', 'Dates', 'Coconut or spices where selected', 'Water'],
    bestFor: ['Local drink lovers', 'Food pairings', 'Event refreshment', 'Family drink orders'],
    storage: 'Keep refrigerated. Shake gently before serving if natural settling occurs.',
    delivery: 'Available for next-day chilled delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway communities, and selected Lagos routes.',
    reviewNote: 'Verified drink reviews will be added as customer feedback becomes available.',
    faqs: [
      { question: 'Does tiger nut drink need refrigeration?', answer: 'Yes. It should be refrigerated after delivery and served chilled.' },
      { question: 'Can I order 30cl or 35cl bottles?', answer: 'Available sizes depend on what is active in the shop at the time of ordering.' },
    ],
    related: ['zobo', 'yoghurt', 'fruit-parfait'],
  },
  {
    slug: 'zobo',
    name: 'Zobo',
    categorySlug: 'drinks',
    categoryName: 'Drinks',
    price: 1200,
    image: LOGO_URL,
    alt: 'Peaceful Taste bottled zobo hibiscus drink for Nigerian food orders',
    sizes: ['30cl and 35cl bottles where available', 'Bulk bottles by request', 'Party drink packs by WhatsApp confirmation'],
    description: 'Refreshing hibiscus zobo drink bottled for Nigerian food orders, parties, snacks, and chilled daily refreshment.',
    longDescription: 'Peaceful Taste zobo is a refreshing bottled hibiscus drink for customers who want a familiar Nigerian taste with meals, pastries, puff puff, and snack packs. It works for home orders, office lunch pairings, small events, and chilled daily refreshment. The drink is best enjoyed cold and handled as a chilled product.',
    ingredients: ['Hibiscus leaves', 'Ginger', 'Pineapple or spices where selected', 'Sweetener'],
    bestFor: ['Rice and food pairings', 'Snack packs', 'Office lunch drinks', 'Small party refreshment'],
    storage: 'Keep refrigerated and serve chilled. Avoid keeping zobo in direct heat after delivery.',
    delivery: 'Next-day bottled drink delivery is available across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
    reviewNote: 'Verified zobo reviews will be added here as real customer feedback is collected.',
    faqs: [
      { question: 'Is zobo good with pastries?', answer: 'Yes. Zobo pairs well with puff puff, pies, chin-chin, and many Nigerian meals.' },
      { question: 'How should I store zobo?', answer: 'Keep it refrigerated and drink chilled for best taste.' },
    ],
    related: ['tiger-nut-drink', 'yoghurt', 'puff-puff'],
  },
  {
    slug: 'pastries',
    name: 'Pastries',
    categorySlug: 'pastries',
    categoryName: 'Pastries',
    price: 1500,
    image: LOGO_URL,
    alt: 'Peaceful Taste Nigerian pastries including pies, chin-chin, doughnuts, and shawarma',
    sizes: ['Single packs where available', 'Assorted pastry packs', 'Bulk/event packs by WhatsApp confirmation'],
    description: 'Fresh Nigerian pastries and snacks including pies, doughnuts, chin-chin, shawarma, and quick bites.',
    longDescription: 'Peaceful Taste pastries are prepared for customers who need reliable Nigerian snacks for personal cravings, office treats, small gatherings, and event packs. Options may include pies, doughnuts, chin-chin, shawarma, and other active pastry products in the shop. They are easy to combine with bottled drinks, parfait cups, cakes, and food trays.',
    ingredients: ['Flour', 'Butter or margarine', 'Seasoned fillings', 'Sugar or spices depending on item'],
    bestFor: ['Office treats', 'Small chops tables', 'Family snack orders', 'Drink pairings'],
    storage: 'Keep pastries covered and in a cool place. Reheat suitable items gently if needed, but avoid overheating fried or baked snacks.',
    delivery: 'Order before 6:00 PM for next-day delivery planning. Bulk pastry orders should be discussed early through WhatsApp.',
    reviewNote: 'Verified pastry reviews will be added once customer feedback is available.',
    faqs: [
      { question: 'Can pastries be ordered in bulk?', answer: 'Yes. Bulk pastry orders are available depending on quantity, timing, and current shop availability.' },
      { question: 'What drinks pair well with pastries?', answer: 'Zobo, yoghurt, tiger nut drink, and parfait cups are good add-ons.' },
    ],
    related: ['puff-puff', 'cakes', 'zobo'],
  },
  {
    slug: 'puff-puff',
    name: 'Puff Puff',
    categorySlug: 'pastries',
    categoryName: 'Pastries',
    price: 1500,
    image: LOGO_URL,
    alt: 'Peaceful Taste Nigerian puff puff snack pack for delivery',
    sizes: ['Small snack packs where available', 'Party packs by request', 'Bulk puff puff orders by WhatsApp confirmation'],
    description: 'Soft golden Nigerian puff puff prepared for snack boxes, small chops, home orders, and event trays.',
    longDescription: 'Peaceful Taste puff puff is a familiar Nigerian snack made for quick enjoyment, party packs, office sharing, and small chops-style orders. It is best ordered ahead so it can be prepared fresh and packed neatly for delivery. Puff puff also pairs well with zobo, yoghurt, tiger nut drink, and pastry selections.',
    ingredients: ['Flour', 'Yeast', 'Sugar', 'Nutmeg', 'Oil'],
    bestFor: ['Small chops trays', 'Children parties', 'Office sharing', 'Weekend snack orders'],
    storage: 'Best enjoyed fresh. Keep covered after delivery and avoid leaving it exposed for long periods.',
    delivery: 'Best ordered ahead for next-day delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
    reviewNote: 'Verified puff puff reviews will be shown after real customer feedback is collected.',
    faqs: [
      { question: 'Is puff puff best eaten fresh?', answer: 'Yes. Puff puff is best enjoyed fresh after delivery.' },
      { question: 'Can I add drinks to puff puff?', answer: 'Yes. Zobo, yoghurt, and tiger nut drink are useful pairings.' },
    ],
    related: ['pastries', 'zobo', 'cakes'],
  },
  {
    slug: 'soups',
    name: 'Nigerian Soups',
    categorySlug: 'soups',
    categoryName: 'Soups',
    price: 6500,
    image: LOGO_URL,
    alt: 'Peaceful Taste Nigerian soup bowls for Magboro, Ibafo, Mowe and Lagos delivery',
    seoTitle: 'Nigerian Soups in Magboro, Ibafo and Lagos | Peaceful Taste',
    metaDescription: 'Order Nigerian soups from Peaceful Taste with next-day delivery to Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway and selected Lagos routes.',
    sizes: ['Single bowl portions where available', 'Family portions on request', 'Event and bulk soup bowls by WhatsApp confirmation'],
    description: 'Fresh Nigerian soups prepared for home meals, family bowls, office lunch, and next-day delivery.',
    longDescription: 'Peaceful Taste Nigerian soups are prepared for customers who want warm, familiar food without kitchen stress. Options may include egusi, ogbono, afang, okro, white soup, and other active soup products in the shop. Soup orders work well for family meals, office lunch support, weekend cravings, and small gatherings across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
    ingredients: ['Fresh soup base', 'Vegetables where applicable', 'Palm oil or local spices where applicable', 'Protein options where selected', 'Peaceful Taste seasoning'],
    bestFor: ['Home lunch or dinner', 'Family food bowls', 'Weekend meals', 'Office lunch support'],
    storage: 'Keep soup covered and refrigerate if it will not be eaten immediately. Reheat properly before serving and avoid leaving cooked food at room temperature for long periods.',
    delivery: 'Soup orders follow next-day delivery. Please place orders early and provide a complete address, phone number, and landmark for Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway, or selected Lagos delivery.',
    reviewNote: 'Verified Google Business Profile soup reviews will be displayed here once review text is provided or publicly accessible. No fake reviews are shown.',
    faqs: [
      { question: 'Can I choose the soup type?', answer: 'Yes. Choose available soup products in the shop or contact Peaceful Taste on WhatsApp to confirm what is available for your delivery day.' },
      { question: 'Can soup be ordered in family portions?', answer: 'Yes. Family and bulk portions should be confirmed on WhatsApp so quantity, protein options, and delivery timing can be agreed before payment.' },
    ],
    related: ['rice-meals', 'pepper-soup', 'zobo'],
  },
  {
    slug: 'rice-meals',
    name: 'Rice Meals',
    categorySlug: 'rice-meals',
    categoryName: 'Rice Meals',
    price: 4500,
    image: LOGO_URL,
    alt: 'Peaceful Taste Nigerian rice meals for next-day food delivery',
    seoTitle: 'Rice Meals Delivery in Magboro and Lagos | Peaceful Taste',
    metaDescription: 'Order Nigerian rice meals from Peaceful Taste including jollof rice, fried rice and coconut rice for next-day delivery around Magboro, Ibafo, Mowe and Lagos.',
    sizes: ['Single meal packs where available', 'Family trays by request', 'Office and event trays by WhatsApp confirmation'],
    description: 'Jollof rice, fried rice, coconut rice, and Nigerian rice meal packs prepared for clear portions and reliable delivery.',
    longDescription: 'Peaceful Taste rice meals are designed for customers who want satisfying Nigerian food with straightforward ordering and clear delivery planning. Rice options may include jollof rice, fried rice, coconut rice, and active rice trays in the shop. They are suitable for home meals, office lunch, group orders, weekend family bowls, and small events.',
    ingredients: ['Rice', 'Vegetables where applicable', 'Tomato or curry base where selected', 'Seasoning', 'Protein option where selected'],
    bestFor: ['Lunch packs', 'Family meals', 'Office orders', 'Small event trays'],
    storage: 'Serve warm where possible. Refrigerate leftovers quickly and reheat thoroughly before eating.',
    delivery: 'Rice meals are prepared for next-day delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
    reviewNote: 'Verified Google reviews for rice meals will be added when real review text is available.',
    faqs: [
      { question: 'Can I order rice meals for office lunch?', answer: 'Yes. Office and bulk lunch packs can be arranged through WhatsApp with delivery location and timing confirmed early.' },
      { question: 'Are protein options included?', answer: 'Protein options depend on the active product and order details. Confirm available options in the shop or on WhatsApp before payment.' },
    ],
    related: ['spaghetti', 'soups', 'drinks'],
  },
  {
    slug: 'spaghetti',
    name: 'Spaghetti',
    categorySlug: 'spaghetti',
    categoryName: 'Spaghetti',
    price: 4000,
    image: LOGO_URL,
    alt: 'Peaceful Taste spaghetti meal packs for Nigerian food delivery',
    seoTitle: 'Spaghetti Delivery in Magboro, Ibafo and Lagos | Peaceful Taste',
    metaDescription: 'Order tasty spaghetti meal packs from Peaceful Taste for next-day delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway and selected Lagos routes.',
    sizes: ['Single meal packs where available', 'Family portions on request', 'Event trays by WhatsApp confirmation'],
    description: 'Tasty spaghetti meal packs for lunch, family meals, small events, and simple next-day ordering.',
    longDescription: 'Peaceful Taste spaghetti is prepared for customers who want a familiar, easy-to-enjoy meal that works for lunch packs, home dinners, office food, and small gatherings. It can be paired with drinks, pastries, or other Nigerian meals depending on what is active in the shop.',
    ingredients: ['Spaghetti', 'Tomato or pepper sauce', 'Vegetables where selected', 'Seasoning', 'Protein option where selected'],
    bestFor: ['Office lunch', 'Home meals', 'Children meals', 'Small group orders'],
    storage: 'Serve warm. If keeping for later, refrigerate promptly and reheat properly before eating.',
    delivery: 'Spaghetti orders follow the next-day delivery policy. Order early and provide accurate delivery details.',
    reviewNote: 'Real Google or customer reviews for spaghetti will be shown after verified feedback is available.',
    faqs: [
      { question: 'Can spaghetti be ordered in trays?', answer: 'Yes, tray or bulk spaghetti orders should be discussed on WhatsApp before payment.' },
      { question: 'Can I pair spaghetti with drinks?', answer: 'Yes. Zobo, yoghurt, tiger nut drink, or bottled drinks are good add-ons where available.' },
    ],
    related: ['rice-meals', 'zobo', 'pastries'],
  },
  {
    slug: 'pepper-soup',
    name: 'Pepper Soup',
    categorySlug: 'pepper-soup',
    categoryName: 'Pepper Soup',
    price: 6000,
    image: LOGO_URL,
    alt: 'Peaceful Taste Nigerian pepper soup for warm meal delivery',
    seoTitle: 'Pepper Soup Delivery in Magboro and Lagos | Peaceful Taste',
    metaDescription: 'Order Nigerian pepper soup from Peaceful Taste with next-day delivery support around Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway and selected Lagos routes.',
    sizes: ['Single bowls where available', 'Family bowls on request', 'Event/bulk bowls by WhatsApp confirmation'],
    description: 'Warm Nigerian pepper soup prepared for comfort meals, evening cravings, and small family orders.',
    longDescription: 'Peaceful Taste pepper soup is made for customers who want a warm Nigerian meal with a bold, comforting flavour profile. It is suitable for home meals, family bowls, evening cravings, and small gatherings where customers want a soup-style meal that feels fresh and familiar.',
    ingredients: ['Pepper soup spice blend', 'Fresh pepper', 'Scent leaf or herbs where selected', 'Protein option where selected', 'Seasoning'],
    bestFor: ['Evening meals', 'Comfort food', 'Family bowls', 'Small gatherings'],
    storage: 'Serve hot where possible. Refrigerate leftovers and reheat thoroughly before serving.',
    delivery: 'Pepper soup follows next-day delivery. Confirm protein options, quantity, and delivery location before payment if placing a custom order.',
    reviewNote: 'Verified pepper soup reviews will appear here after real Google/customer review text is available.',
    faqs: [
      { question: 'Can I choose the protein?', answer: 'Protein availability depends on active products and custom order confirmation through WhatsApp.' },
      { question: 'Is pepper soup delivered hot?', answer: 'Delivery temperature can vary by distance and traffic. Reheat before serving if needed.' },
    ],
    related: ['soups', 'rice-meals', 'drinks'],
  },
  {
    slug: 'snacks',
    name: 'Snacks',
    categorySlug: 'snacks',
    categoryName: 'Snacks',
    price: 1500,
    image: LOGO_URL,
    alt: 'Peaceful Taste Nigerian snacks, pastries and small chops for delivery',
    seoTitle: 'Nigerian Snacks Delivery in Magboro and Lagos | Peaceful Taste',
    metaDescription: 'Order Nigerian snacks from Peaceful Taste including puff puff, chin-chin, pies, doughnuts and snack packs for Magboro, Ibafo, Mowe and Lagos delivery.',
    sizes: ['Single snack packs where available', 'Office snack boxes on request', 'Bulk/event snack packs by WhatsApp confirmation'],
    description: 'Nigerian snacks and small chops-style treats for cravings, office sharing, children parties, and events.',
    longDescription: 'Peaceful Taste snacks bring together easy-to-order Nigerian treats for customers who want something quick, neat, and satisfying. Options may include puff puff, chin-chin, pies, doughnuts, shawarma, and active snack products in the shop. Snack orders work well with zobo, yoghurt, tiger nut drink, parfait cups, and cakes.',
    ingredients: ['Flour or snack base', 'Sugar or savoury seasoning', 'Fillings where selected', 'Oil or baked pastry ingredients where applicable'],
    bestFor: ['Office sharing', 'Children parties', 'Snack cravings', 'Small chops tables'],
    storage: 'Keep snacks covered and in a cool dry place. Reheat suitable baked items gently if needed.',
    delivery: 'Order early for next-day delivery. Bulk snack orders should be confirmed through WhatsApp.',
    reviewNote: 'Verified Google snack reviews will be shown once real review text is available.',
    faqs: [
      { question: 'Can I order assorted snack packs?', answer: 'Yes. Assorted packs depend on available products and should be confirmed on WhatsApp.' },
      { question: 'Can snacks be ordered for events?', answer: 'Yes. Event and bulk snack orders should be placed early so quantity and timing can be planned.' },
    ],
    related: ['puff-puff', 'pastries', 'drinks'],
  },
  {
    slug: 'drinks',
    name: 'Drinks',
    categorySlug: 'drinks',
    categoryName: 'Drinks',
    price: 1200,
    image: LOGO_URL,
    alt: 'Peaceful Taste bottled Nigerian drinks including zobo, yoghurt and tiger nut drink',
    seoTitle: 'Drinks Delivery in Magboro, Ibafo and Lagos | Peaceful Taste',
    metaDescription: 'Order chilled drinks from Peaceful Taste including zobo, yoghurt, tiger nut drink and bottled refreshments for next-day delivery around Magboro, Ibafo, Mowe and Lagos.',
    sizes: ['30cl and 35cl bottles where available', 'Bulk drink packs by request', 'Event drink orders by WhatsApp confirmation'],
    description: 'Chilled bottled drinks including zobo, yoghurt, tiger nut drink, and refreshments for meals, snacks, and events.',
    longDescription: 'Peaceful Taste drinks are prepared for customers who want refreshing bottled options that pair well with Nigerian meals, pastries, snacks, parfait cups, and event packs. Drink availability may include zobo, yoghurt, tiger nut drink, and other active bottled products in the shop.',
    ingredients: ['Drink-specific base', 'Sweetener where selected', 'Natural flavouring or spices where applicable', 'Water'],
    bestFor: ['Meal pairings', 'Snack boxes', 'Office refreshment', 'Party drink packs'],
    storage: 'Keep drinks refrigerated after delivery. Serve chilled for best taste and avoid long exposure to heat.',
    delivery: 'Chilled drinks follow next-day delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
    reviewNote: 'Verified Google Business Profile drink reviews will be displayed after real review text is available.',
    faqs: [
      { question: 'Can I mix zobo, yoghurt and tiger nut drink in one order?', answer: 'Yes, mix-and-match depends on active stock and can be confirmed in the shop or on WhatsApp.' },
      { question: 'Are drinks delivered chilled?', answer: 'They are prepared as chilled products and should be refrigerated immediately after delivery.' },
    ],
    related: ['zobo', 'yoghurt', 'tiger-nut-drink'],
  },
];

export const seoCategories: SeoCategory[] = [
  {
    slug: 'cakes',
    name: 'Cakes',
    title: 'Cakes in Lagos, Arepo and Magboro',
    description: 'Order premium celebration cakes from Peaceful Taste with next-day delivery support across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
    intro: 'Explore cakes for birthdays, gifting, office celebrations, and intimate Nigerian events, prepared fresh and packaged neatly for delivery.',
    details: 'This category is for customers who want a polished cake order with clear delivery planning and a simple way to ask questions before payment.',
    bestFor: ['Birthday cakes', 'Office celebrations', 'Thank-you gifts', 'Weekend family events'],
    delivery: 'Order before 6:00 PM for next-day delivery consideration. Custom cake details should be confirmed early on WhatsApp.',
    productSlugs: ['cakes'],
  },
  {
    slug: 'drinks',
    name: 'Drinks',
    title: 'Zobo, Tiger Nut Drink and Bottled Refreshments',
    description: 'Shop chilled Nigerian drinks including zobo, tiger nut drink, and yoghurt from Peaceful Taste for Magboro, Arepo, Ibafo, Mowe, and Lagos delivery.',
    intro: 'Refreshing bottled drinks for meals, snack packs, events, and daily orders across key Lagos-Ibadan Expressway delivery areas.',
    details: 'Choose bottled drinks for food pairings, office lunch, home refreshment, or party packs. Chilled products should be refrigerated after delivery.',
    bestFor: ['Meal pairings', 'Office refreshment', 'Party drink packs', 'Snack bundles'],
    delivery: 'Drinks are handled as chilled products and delivered next day where possible after payment confirmation.',
    productSlugs: ['zobo', 'tiger-nut-drink', 'yoghurt'],
  },
  {
    slug: 'pastries',
    name: 'Pastries',
    title: 'Nigerian Pastries and Snacks',
    description: 'Order puff puff, pies, chin-chin, doughnuts, shawarma, and Nigerian pastries from Peaceful Taste with local delivery support.',
    intro: 'Fresh pastries and small chops made for snack cravings, office treats, family orders, and events.',
    details: 'This category is useful for quick treats, bulk snack packs, and combinations with zobo, yoghurt, tiger nut drink, or cakes.',
    bestFor: ['Office snack packs', 'Small gatherings', 'Children parties', 'Weekend treats'],
    delivery: 'Order early for next-day delivery. Bulk pastry orders should be confirmed through WhatsApp.',
    productSlugs: ['pastries', 'puff-puff'],
  },
  {
    slug: 'parfait',
    name: 'Parfait',
    title: 'Fruit Parfait Cups',
    description: 'Order chilled fruit parfait cups layered with yoghurt, fruit, and granola from Peaceful Taste.',
    intro: 'Creamy parfait cups for breakfast, dessert, office orders, gifting, and chilled Lagos deliveries.',
    details: 'Parfait cups are prepared as chilled products for customers who want a fresh, neat and light treat.',
    bestFor: ['Breakfast', 'Dessert', 'Office treats', 'Gift packs'],
    delivery: 'Keep parfait refrigerated after delivery and order before 6:00 PM for next-day planning.',
    productSlugs: ['fruit-parfait'],
  },
  {
    slug: 'yoghurt',
    name: 'Yoghurt',
    title: 'Bottled Yoghurt',
    description: 'Shop smooth bottled yoghurt from Peaceful Taste with next-day chilled delivery support.',
    intro: 'Fresh yoghurt bottles for daily refreshment, parfait pairings, and event drink packs.',
    details: 'Yoghurt works well as a chilled drink for home, offices, schools, and snack pairings.',
    bestFor: ['Home refreshment', 'Snack pairings', 'Office drink packs', 'Parfait add-ons'],
    delivery: 'Delivered chilled across supported areas. Refrigerate immediately after delivery.',
    productSlugs: ['yoghurt'],
  },
  {
    slug: 'soups',
    name: 'Soups',
    title: 'Nigerian Soups in Magboro, Ibafo, Mowe and Lagos',
    description: 'Order Nigerian soups from Peaceful Taste with next-day delivery across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway and selected Lagos routes.',
    intro: 'Fresh Nigerian soups for home meals, family bowls, office lunch support, weekend cravings, and small gatherings.',
    details: 'Soup options depend on active shop products and may include egusi, ogbono, afang, okro, white soup, and custom soup bowls confirmed through WhatsApp.',
    bestFor: ['Family meals', 'Weekend food bowls', 'Office lunch support', 'Bulk soup orders'],
    delivery: 'Order early for next-day delivery. Provide a complete address and landmark so dispatch can be planned properly.',
    productSlugs: ['soups', 'pepper-soup'],
  },
  {
    slug: 'rice-meals',
    name: 'Rice Meals',
    title: 'Rice Meals and Nigerian Food Trays',
    description: 'Order jollof rice, fried rice, coconut rice and Nigerian rice meals from Peaceful Taste for Magboro, Ibafo, Mowe and Lagos delivery.',
    intro: 'Rice meals for lunch packs, home dinners, office orders, family trays, and small event food delivery.',
    details: 'Rice orders are built around clear portions, neat packaging, and next-day delivery planning so customers can order with confidence.',
    bestFor: ['Lunch packs', 'Office food', 'Family trays', 'Small event orders'],
    delivery: 'Rice meals follow next-day delivery and may require earlier confirmation for trays, proteins, or bulk orders.',
    productSlugs: ['rice-meals', 'spaghetti'],
  },
  {
    slug: 'spaghetti',
    name: 'Spaghetti',
    title: 'Spaghetti Meal Packs',
    description: 'Order Peaceful Taste spaghetti meal packs for next-day delivery around Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway and selected Lagos routes.',
    intro: 'Tasty spaghetti portions for lunch, home meals, children meals, office orders, and simple Nigerian food delivery.',
    details: 'Spaghetti can be ordered as single packs or discussed as family/event portions through WhatsApp when available.',
    bestFor: ['Office lunch', 'Home meals', 'Children meals', 'Group orders'],
    delivery: 'Order before the delivery day and confirm special quantity requests early through WhatsApp.',
    productSlugs: ['spaghetti'],
  },
  {
    slug: 'pepper-soup',
    name: 'Pepper Soup',
    title: 'Pepper Soup Delivery',
    description: 'Order warm Nigerian pepper soup from Peaceful Taste for next-day delivery around Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway and selected Lagos routes.',
    intro: 'Comforting Nigerian pepper soup for evening meals, family bowls, small gatherings, and warm food cravings.',
    details: 'Protein options and bulk quantities should be confirmed before payment so your order can be prepared correctly.',
    bestFor: ['Evening meals', 'Comfort food', 'Family bowls', 'Small gatherings'],
    delivery: 'Pepper soup follows next-day delivery. Reheat before serving if needed after rider transit.',
    productSlugs: ['pepper-soup'],
  },
  {
    slug: 'snacks',
    name: 'Snacks',
    title: 'Nigerian Snacks and Small Chops',
    description: 'Order Nigerian snacks including puff puff, chin-chin, pies, doughnuts and snack packs from Peaceful Taste with local delivery support.',
    intro: 'Snacks for office sharing, children parties, weekend cravings, small chops tables, and drink pairings.',
    details: 'Snack availability depends on active shop products. Bulk and assorted snack packs should be confirmed through WhatsApp.',
    bestFor: ['Office sharing', 'Children parties', 'Snack cravings', 'Small chops tables'],
    delivery: 'Order early for next-day delivery. Bulk snack orders need earlier confirmation.',
    productSlugs: ['snacks', 'puff-puff', 'pastries'],
  },
];

export function formatNaira(amount: number) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const conversionStats = [
  {
    label: 'Verified Google reviews',
    value: `${googleReviews.length}`,
    detail: 'Real customer feedback from Peaceful Taste Google Business Profile.',
  },
  {
    label: 'Secure payment options',
    value: '2',
    detail: 'Flutterwave checkout and verified direct bank transfer.',
  },
  {
    label: 'Delivery route focus',
    value: '6+',
    detail: 'Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.',
  },
];

export const chefRecommendations = [
  {
    slug: 'fruit-parfait',
    title: 'Chef recommendation for breakfast',
    reason: 'A chilled, light option that works for morning cravings, office snacks, and healthy dessert moments.',
  },
  {
    slug: 'rice-meals',
    title: 'Chef recommendation for lunch',
    reason: 'A practical Nigerian meal choice when customers want something filling, familiar, and easy to pair with drinks.',
  },
  {
    slug: 'zobo',
    title: 'Chef recommendation for refreshment',
    reason: 'A bright hibiscus drink that pairs well with pastries, puff puff, rice meals, and weekend orders.',
  },
];

export const customerPhotoReviewMoments = googleReviews.map((review, index) => {
  const matchingProducts = ['fruit-parfait', 'rice-meals', 'zobo', 'pastries', 'cakes'];
  const product = seoProducts.find((item) => item.slug === matchingProducts[index]) ?? seoProducts[index % seoProducts.length];

  return {
    ...review,
    productSlug: product.slug,
    productName: product.name,
    imageAlt: `${product.name} product moment paired with a real Peaceful Taste Google review`,
  };
});

export const nutritionGuides: Record<string, { title: string; summary: string; highlights: string[]; note: string }> = {
  cakes: {
    title: 'Celebration nutrition note',
    summary: 'Cakes are best treated as occasional celebration desserts. Portion size, storage temperature, and pairing with lighter drinks can help guests enjoy them comfortably.',
    highlights: ['Contains carbohydrates and sugars', 'May contain dairy, eggs, and gluten', 'Best served in controlled portions'],
    note: 'Tell us about allergies before ordering custom cakes.',
  },
  'fruit-parfait': {
    title: 'Fresh parfait nutrition note',
    summary: 'Fruit parfait can be a useful light breakfast or snack because it combines yoghurt, fruit, and crunchy grains in one chilled cup.',
    highlights: ['Yoghurt-based dairy option', 'Contains fruit and granola', 'Best enjoyed chilled soon after delivery'],
    note: 'Sweetness and toppings may vary by active product option.',
  },
  yoghurt: {
    title: 'Yoghurt nutrition note',
    summary: 'Yoghurt is a chilled dairy drink that can support snack pairings and light refreshment when kept properly refrigerated.',
    highlights: ['Dairy-based drink', 'May contain added sweetener', 'Pairs well with pastries and parfait cups'],
    note: 'Keep refrigerated and confirm flavour options before bulk orders.',
  },
  drinks: {
    title: 'Drink freshness note',
    summary: 'Bottled drinks are intended for chilled refreshment and meal pairing. Refrigeration after delivery protects flavour and quality.',
    highlights: ['Best served cold', 'Sweetness may vary by drink', 'Useful for meals, snacks, and event packs'],
    note: 'Drink ingredients differ by product, so check each drink before ordering for dietary needs.',
  },
  zobo: {
    title: 'Zobo nutrition note',
    summary: 'Zobo is a hibiscus-based Nigerian drink often enjoyed chilled with meals and snacks.',
    highlights: ['Hibiscus drink base', 'May include ginger or fruit notes', 'Best consumed chilled'],
    note: 'Confirm sweetness preferences before bulk orders where customisation is available.',
  },
  'tiger-nut-drink': {
    title: 'Tiger nut drink nutrition note',
    summary: 'Tiger nut drink is a fuller Nigerian refreshment that may contain tiger nuts, dates, coconut, and spices depending on the preparation.',
    highlights: ['Nut-based local drink', 'Naturally creamy texture', 'Best shaken gently and served cold'],
    note: 'Customers with nut sensitivities should confirm ingredients before ordering.',
  },
  pastries: {
    title: 'Pastry nutrition note',
    summary: 'Pastries are satisfying snack options best enjoyed fresh and paired with drinks or lighter meals.',
    highlights: ['May contain wheat and dairy', 'Can be baked or fried depending on item', 'Suitable for controlled snack portions'],
    note: 'Ask about fillings and allergens before bulk pastry orders.',
  },
  'puff-puff': {
    title: 'Puff puff nutrition note',
    summary: 'Puff puff is a classic Nigerian fried snack, best enjoyed fresh and shared in sensible portions.',
    highlights: ['Wheat-based snack', 'Fried snack profile', 'Pairs well with zobo or yoghurt'],
    note: 'Best eaten fresh after delivery.',
  },
  soups: {
    title: 'Soup nutrition note',
    summary: 'Nigerian soups can provide vegetables, spices, and protein depending on the selected option and serving portion.',
    highlights: ['Protein depends on order choice', 'Vegetable content varies by soup type', 'Reheat thoroughly before serving'],
    note: 'Confirm protein, spice level, and serving size before custom soup orders.',
  },
  'rice-meals': {
    title: 'Rice meal nutrition note',
    summary: 'Rice meals are filling lunch and dinner options. Pairing with protein, vegetables, and a chilled drink makes the meal more balanced.',
    highlights: ['Carbohydrate-rich meal', 'Protein depends on selected option', 'Works for office and family portions'],
    note: 'Refrigerate leftovers quickly and reheat thoroughly.',
  },
  spaghetti: {
    title: 'Spaghetti nutrition note',
    summary: 'Spaghetti is a practical meal base that can be made more balanced with vegetables, protein, and controlled portion sizes.',
    highlights: ['Carbohydrate-rich meal', 'Sauce and protein vary by option', 'Suitable for lunch packs'],
    note: 'Best served warm after delivery.',
  },
  'pepper-soup': {
    title: 'Pepper soup nutrition note',
    summary: 'Pepper soup is a warm Nigerian meal where the protein choice, spice level, and portion size shape the overall nutritional profile.',
    highlights: ['Protein depends on selected option', 'Spice-forward broth', 'Serve hot or reheat before eating'],
    note: 'Confirm protein and spice preference before payment.',
  },
  snacks: {
    title: 'Snack nutrition note',
    summary: 'Snack packs are best used for sharing, light cravings, and event bites rather than replacing full balanced meals.',
    highlights: ['Ingredients vary by snack', 'May contain wheat, dairy, or fried items', 'Good for sharing portions'],
    note: 'Ask about allergens when ordering assorted packs.',
  },
};

export const categoryFaqs: Record<string, Array<{ question: string; answer: string }>> = {
  cakes: [
    { question: 'Can I order a cake for next-day delivery?', answer: 'Yes, but cakes should be ordered early and custom details should be confirmed on WhatsApp before payment.' },
    { question: 'Do you deliver cakes to Magboro, Ibafo, Mowe and Lagos?', answer: 'Peaceful Taste supports Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway communities, and selected Lagos routes.' },
    { question: 'Can I request a colour, inscription, or size?', answer: 'Yes. Send the cake size, colour idea, inscription, date, and delivery address on WhatsApp for confirmation.' },
  ],
  drinks: [
    { question: 'Are Peaceful Taste drinks delivered chilled?', answer: 'Drinks are prepared as chilled products and should be refrigerated immediately after delivery.' },
    { question: 'Can I mix zobo, yoghurt and tiger nut drink in one order?', answer: 'Yes, mix-and-match drink orders depend on active stock and can be confirmed during checkout or on WhatsApp.' },
    { question: 'What bottle sizes are available?', answer: 'Available sizes depend on the live shop product, commonly including 30cl and 35cl bottles where available.' },
  ],
  pastries: [
    { question: 'Can I order pastries for an office or party?', answer: 'Yes. Bulk pastry and snack orders should be placed early so quantity and dispatch can be planned properly.' },
    { question: 'Which drinks go well with pastries?', answer: 'Zobo, yoghurt, tiger nut drink, and parfait cups are practical additions to pastry orders.' },
    { question: 'Are pastries delivered fresh?', answer: 'Pastries are prepared and packed for freshness, then delivered through the next-day delivery process.' },
  ],
  parfait: [
    { question: 'Should fruit parfait be refrigerated?', answer: 'Yes. Fruit parfait is a chilled product and should be refrigerated immediately after delivery.' },
    { question: 'Can parfait be ordered for office breakfast?', answer: 'Yes. Parfait cups work well for office breakfast, meetings, gift packs, and light dessert orders.' },
    { question: 'Can I order parfait in bulk?', answer: 'Bulk parfait cups should be confirmed on WhatsApp early so timing and packaging can be planned.' },
  ],
  yoghurt: [
    { question: 'Is the yoghurt bottled?', answer: 'Yes. Peaceful Taste yoghurt is bottled where available and should be kept chilled after delivery.' },
    { question: 'Can yoghurt be paired with snacks?', answer: 'Yes. Yoghurt pairs well with puff puff, pastries, chin-chin, and parfait orders.' },
    { question: 'Do you deliver yoghurt around Lagos-Ibadan Expressway?', answer: 'Yes, supported areas include Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.' },
  ],
  soups: [
    { question: 'Can I order soup in family portions?', answer: 'Yes. Family bowls and bulk soup orders should be discussed on WhatsApp before payment.' },
    { question: 'Can I choose protein for soup?', answer: 'Protein availability depends on the active product and can be confirmed before checkout.' },
    { question: 'How should soup be stored after delivery?', answer: 'Refrigerate if it will not be eaten immediately and reheat thoroughly before serving.' },
  ],
  'rice-meals': [
    { question: 'Can rice meals be ordered for office lunch?', answer: 'Yes. Office lunch packs and group orders should be confirmed early for next-day delivery planning.' },
    { question: 'Are proteins included in rice meal prices?', answer: 'Protein details depend on the specific product. Check the product page or ask on WhatsApp before payment.' },
    { question: 'Can I order rice trays for events?', answer: 'Yes. Tray orders should be planned early through WhatsApp so quantity and timing can be confirmed.' },
  ],
  spaghetti: [
    { question: 'Can spaghetti be ordered in family portions?', answer: 'Yes, family or tray quantities can be arranged when available and confirmed on WhatsApp.' },
    { question: 'What can I pair with spaghetti?', answer: 'Spaghetti pairs well with zobo, yoghurt, tiger nut drink, pastries, and other active food items.' },
    { question: 'Is spaghetti available for next-day delivery?', answer: 'Yes, when active in the shop and ordered before the cut-off time for next-day delivery planning.' },
  ],
  'pepper-soup': [
    { question: 'Can I choose my pepper soup protein?', answer: 'Protein options depend on availability and should be confirmed on WhatsApp before payment.' },
    { question: 'Is pepper soup delivered hot?', answer: 'Delivery temperature can change during transit, so reheat before serving if needed.' },
    { question: 'Can I order pepper soup for small gatherings?', answer: 'Yes. Bulk or family portions should be discussed early so preparation can be planned.' },
  ],
  snacks: [
    { question: 'Can I order assorted snack packs?', answer: 'Yes. Assorted packs depend on available products and should be confirmed before payment.' },
    { question: 'Do snacks work for children parties?', answer: 'Yes. Snack packs and small chops-style items are practical for children parties and office sharing.' },
    { question: 'Can I add drinks to snack orders?', answer: 'Yes. Zobo, yoghurt, tiger nut drink, and bottled refreshments are useful add-ons where available.' },
  ],
};

export const landingPageContent = {
  catering: {
    slug: 'catering',
    title: 'Premium Catering in Magboro, Ibafo, Mowe and Lagos',
    metaDescription: 'Plan Peaceful Taste catering for birthdays, office events, intimate gatherings, Nigerian meals, pastries, drinks, cakes and dessert tables around Magboro, Ibafo, Mowe and Lagos.',
    eyebrow: 'Event catering',
    hero: 'Premium Nigerian catering for events that need neat food, clear planning, and reliable presentation.',
    intro: 'Peaceful Taste supports private events, family gatherings, office treats, dessert tables, snacks, drinks, cakes, and Nigerian meals with a calm ordering process and next-day planning where possible.',
    sections: [
      ['Event-ready menu planning', 'Choose cakes, rice meals, soups, snacks, bottled drinks, parfait cups, pastries, and custom product combinations depending on current shop availability.'],
      ['Packaging and presentation', 'Orders are planned around neat presentation, clear labelling, and packaging that can survive normal delivery movement.'],
      ['WhatsApp-led planning', 'Use WhatsApp to confirm date, guest count, location, budget, product mix, and delivery timing before payment.'],
    ],
    packages: ['Birthday and family events', 'Office snack tables', 'Dessert and drink packs', 'Small private gatherings'],
    faqs: [
      { question: 'How early should I request catering?', answer: 'Please contact Peaceful Taste as early as possible. Larger events need more planning time than standard shop orders.' },
      { question: 'Can I mix food, drinks, pastries, and cakes?', answer: 'Yes. Available products can be combined into a custom catering order after WhatsApp confirmation.' },
      { question: 'Do you cater outside Magboro and Ibafo?', answer: 'Selected Lagos routes may be supported depending on order size, route, timing, and rider availability.' },
    ],
  },
  corporate: {
    slug: 'corporate-meals',
    title: 'Corporate Meal Delivery and Office Food Packs',
    metaDescription: 'Order Peaceful Taste corporate meals, office lunch packs, parfait cups, bottled drinks, pastries and snack boxes for teams around Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway and Lagos.',
    eyebrow: 'Corporate meals',
    hero: 'Office-friendly Nigerian meals, snacks, drinks, and dessert packs for teams that need reliable food planning.',
    intro: 'Peaceful Taste helps offices and teams arrange rice meals, spaghetti, soups, snacks, yoghurt, zobo, tiger nut drinks, parfait cups, cakes, and pastries with clear next-day delivery planning.',
    sections: [
      ['Better office ordering', 'Team orders can be grouped by product, quantity, delivery address, and recipient details so checkout stays organised.'],
      ['Balanced meal options', 'Pair rice meals or spaghetti with drinks and lighter options like parfait or yoghurt for a more complete workday order.'],
      ['Clear records and receipts', 'Orders can include customer details, delivery address, payment method, and receipt information for easier workplace tracking.'],
    ],
    packages: ['Office lunch packs', 'Meeting snack boxes', 'Breakfast parfait cups', 'Corporate drink bundles'],
    faqs: [
      { question: 'Can we order office lunch for a team?', answer: 'Yes. Send the product list, quantity, delivery address, and preferred delivery date on WhatsApp.' },
      { question: 'Can corporate orders include receipts?', answer: 'Yes. The checkout flow captures order and payment details so receipts can be generated with complete information.' },
      { question: 'Can we schedule recurring office meals?', answer: 'Recurring orders can be discussed on WhatsApp depending on products, route, quantity, and timing.' },
    ],
  },
} as const;
