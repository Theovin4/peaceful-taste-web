import PageMeta from '@/components/PageMeta';
import { Link } from 'wouter';

const policyPages = {
  refund: {
    eyebrow: 'Refund Policy',
    title: 'Refunds, replacements, and order corrections',
    description: 'Peaceful Taste refund and replacement information for food orders, delivery issues, and payment corrections.',
    path: '/refund-policy',
    sections: [
      ['Confirmed food orders', 'Because food is prepared fresh, confirmed orders cannot usually be cancelled once preparation has started. If there is a clear issue caused by Peaceful Taste, we will review the order and offer a fair correction.'],
      ['Payment issues', 'If a payment is duplicated, overpaid, or not matched to an order, contact Peaceful Taste with the payment reference, customer name, phone number, and order details for review.'],
      ['Delivery concerns', 'Report delivery issues as soon as possible through WhatsApp or email. We may request photos, receipt details, and delivery information so the issue can be checked properly.'],
      ['How refunds are handled', 'Approved refunds or replacements are handled case by case and may depend on order status, product condition, payment confirmation, and delivery circumstances.'],
    ],
  },
  delivery: {
    eyebrow: 'Delivery Policy',
    title: 'Peaceful Taste Next-Day Delivery Policy',
    description:
      'Peaceful Taste next-day delivery policy, order cut-off time, delivery areas, dispatch process, and WhatsApp support for Magboro, Ibafo, Mowe, Lagos-Ibadan Expressway, and Lagos customers.',
    path: '/delivery-policy',
    sections: [
      [
        'Our delivery promise',
        'Peaceful Taste operates a next-day delivery model so every order can be prepared fresh, packed properly, and scheduled with care. This applies to parfait cups, bottled yoghurt, zobo, tiger nut drink, pastries, cakes, soups, rice trays, and custom food orders. We do this because food preparation, chilling, baking, packaging, payment confirmation, and rider planning all happen before dispatch.',
      ],
      [
        'Order cut-off time',
        'Orders should be placed and paid for before 6:00 PM for next-day delivery consideration. Orders placed after 6:00 PM may move to the following delivery day, especially for cakes, bulk orders, cooked meals, soups, party trays, or items that require longer preparation. If you need an urgent order, please contact Peaceful Taste on WhatsApp before checkout so we can confirm availability.',
      ],
      [
        'Delivery locations we currently support',
        'We deliver across Lagos and parts of Ogun, including Lekki, Isheri-Olowo-Ira, Shangisha, Magodo, Ifo, Owode, Magboro, Magboro-Akeran, Ibafo, Mowe and Pakuro. Along the Lagos-Ibadan Expressway route, we also serve Berger, Kara, OPIC, Isheri, Warewa, the Mountain Top University and Prayer City axis, NASFAT Camp, Lotto, Mowe Bus Stop, RCCG Redemption City and Aseese. Delivery timing and fees depend on the exact address, traffic, rider availability and order size. If your area is not listed during checkout, contact Peaceful Taste on WhatsApp before paying so we can confirm the arrangement and fee.',
      ],
      [
        'Magboro, Ibafo, Mowe, and Lagos delivery fees',
        'Delivery fees are calculated during checkout after you select your delivery location. Magboro delivery is charged at NGN 2,500, Ibafo delivery is charged at NGN 3,000, and other available locations are shown before payment is completed. The final receipt should display the selected location, delivery fee, tax, payment method, order items, and full customer delivery details.',
      ],
      [
        'How our delivery process works',
        'After checkout, we review the order details, confirm payment, prepare the products, package the items, and schedule dispatch. When the rider is ready, the customer may be contacted using the phone or WhatsApp number provided at checkout. Please keep your phone reachable on the delivery day so the rider can confirm directions or arrival.',
      ],
      [
        'Address information customers must provide',
        'Please enter a complete delivery address, nearest landmark, recipient name, phone number, and any helpful instruction that will make the rider locate you quickly. Good examples include estate name, street name, house number, gate colour, nearby bus stop, church, school, filling station, or shop. Incomplete addresses can delay delivery because the rider may need to call repeatedly before dispatch can be completed.',
      ],
      [
        'How chilled drinks and parfaits are handled',
        'Parfaits, yoghurt, zobo, and tiger nut drinks are prepared and handled as chilled products. We recommend that customers receive them promptly and refrigerate them immediately after delivery. If the order is being sent to an office, school, event venue, or another person, please make sure someone will be available to collect the package when the rider arrives.',
      ],
      [
        'Cakes, pastries, and food packaging',
        'Cakes, pastries, and cooked Nigerian meals are packaged to protect presentation during normal delivery movement. Cakes should be handled carefully after delivery and kept away from heat. Soups, rice trays, and food bowls should be consumed within a reasonable time or refrigerated if they will not be eaten immediately. Peaceful Taste cannot control handling once the package has been successfully received.',
      ],
      [
        'Payment confirmation before dispatch',
        'Orders are prepared for delivery after successful Flutterwave payment confirmation or verified bank transfer proof. If bank transfer proof is unclear, missing, or does not match the checkout amount, dispatch may be delayed while we confirm the payment. Please use the correct name, phone number, and order details so payment matching is easy.',
      ],
      [
        'Missed delivery or unreachable customer',
        'If the rider arrives and the recipient cannot be reached, Peaceful Taste will attempt to contact the customer using the phone number or WhatsApp details provided during checkout. Extra waiting time, redirection to another address, or repeated delivery attempts may attract additional charges depending on rider availability and distance.',
      ],
      [
        'WhatsApp delivery support',
        'For delivery questions, address corrections, special timing, or location confirmation, contact Peaceful Taste through WhatsApp on +234 902 262 1323. Please include your name, order details, delivery location, and payment reference where necessary so support can respond faster.',
      ],
      [
        'Bulk orders, events, and special timing',
        'For bulk orders, office packs, party trays, cakes, and event catering, please contact us early before the delivery date. Larger orders require more preparation time and may need a separate delivery arrangement. This helps us keep product quality consistent and avoid rushing food that should be prepared carefully.',
      ],
    ],
  },
  faq: {
    eyebrow: 'FAQ',
    title: 'Peaceful Taste Frequently Asked Questions',
    description:
      'Helpful answers about Peaceful Taste orders, next-day delivery, Flutterwave payment, bank transfer, receipts, cakes, parfaits, yoghurt, zobo, tiger nut drink, pastries, and Nigerian meals.',
    path: '/faq',
    sections: [
      [
        'When should I place my order?',
        'Please place your order at least one day before you need it because Peaceful Taste runs next-day deliveries. Early ordering gives us time to prepare fresh parfaits, bottled drinks, pastries, cakes, soups, rice trays, and custom food items without rushing quality or packaging.',
      ],
      [
        'What is the order cut-off time for next-day delivery?',
        'Orders should be placed and paid for before 6:00 PM for next-day delivery consideration. Orders placed after 6:00 PM may be scheduled for the following delivery day, depending on the product and delivery location.',
      ],
      [
        'Do you offer same-day delivery?',
        'Our standard delivery policy is next-day delivery. Same-day requests are not guaranteed and should only be discussed through WhatsApp before checkout. Availability may depend on the product, preparation time, rider availability, distance, traffic, and whether payment can be confirmed quickly.',
      ],
      [
        'What products can I order online?',
        'You can order fruit parfait, cake parfait, yoghurt, zobo, tiger nut drink, puff puff, chin-chin, fish pie, meat pie, chicken pie, doughnut, shawarma, cakes, jollof rice, fried rice, coconut rice, egusi soup, ogbono soup, afang soup, okro soup, white soup, pepper soup, and other listed Peaceful Taste products.',
      ],
      [
        'Where does Peaceful Taste deliver?',
        'We deliver across Lagos and parts of Ogun, including Lekki, Ifo, Owode, Magboro, Ibafo, Mowe and nearby expressway communities. See the delivery policy for the full route list. If your area is not listed during checkout, contact us on WhatsApp before paying so we can confirm delivery and the fee.',
      ],
      [
        'How much is delivery?',
        'Delivery fee is added during checkout after you choose your delivery location. Magboro delivery is NGN 2,500, Ibafo delivery is NGN 3,000, and other delivery areas show their own fee before you pay. The delivery fee is separate from product prices and tax.',
      ],
      [
        'What payment methods do you accept?',
        'Peaceful Taste accepts Flutterwave checkout and direct bank transfer. Flutterwave payments are verified through the payment process, while bank transfers require clear proof of payment. Orders are only treated as confirmed after successful payment verification.',
      ],
      [
        'When do I receive my order number?',
        'An order number is assigned after payment is successfully confirmed. This helps avoid unpaid or incomplete orders entering the confirmed order records. If you pay by bank transfer, make sure your proof of payment is clear and matches the checkout amount.',
      ],
      [
        'Will I receive a receipt?',
        'Yes. Customers should receive an order receipt with the order items, customer details, delivery location, delivery address, payment information, tax, delivery fee, and total amount. Always check that your phone number, email address, and delivery details are correct before submitting your order.',
      ],
      [
        'Can I order through WhatsApp instead of the website?',
        'Yes. You can use the WhatsApp button on the announcement bar, product pages, or floating chat button to ask questions or place a quick order. For best record keeping, checkout through the website is recommended when you want a detailed receipt and order history.',
      ],
      [
        'Can I request a flavour, portion, or packaging option that is not listed?',
        'Yes. Contact Peaceful Taste on WhatsApp before checkout to discuss available flavours, portions, packaging, or event presentation. Custom requests depend on ingredients, preparation time, order quantity, and delivery timing.',
      ],
      [
        'Do you make cakes for birthdays and events?',
        'Yes. Peaceful Taste offers celebration cakes and custom cake requests. Cake orders should be placed early because baking, decorating, packaging, and delivery planning require enough time, especially for birthdays, office celebrations, and weekend events.',
      ],
      [
        'How should I store parfaits, yoghurt, zobo, and tiger nut drink?',
        'Chilled products should be refrigerated as soon as they are received. Parfaits and bottled drinks should not be left in heat or direct sunlight. If you are ordering for an office, event, or someone else, please make sure the recipient is available to collect and store the items properly.',
      ],
      [
        'How can I contact Peaceful Taste for support?',
        'You can contact Peaceful Taste through WhatsApp on +234 902 262 1323 or by using the WhatsApp buttons on the website. For faster help, send your name, order details, delivery address, and payment reference if you have already paid.',
      ],
      [
        'Do you accept bulk orders and catering requests?',
        'Yes. Bulk orders, party packs, office snacks, food trays, drinks, and catering requests can be discussed through WhatsApp. Larger orders should be placed earlier than regular single orders so we can plan ingredients, packaging, timing, and delivery properly.',
      ],
      [
        'What if I enter the wrong delivery address?',
        'Contact Peaceful Taste immediately through WhatsApp if your delivery address is wrong. Address changes may not be possible after dispatch, and redirection to a new location may attract an additional delivery fee depending on distance and rider availability.',
      ],
      [
        'Do you offer food subscription packages?',
        'Yes. Message Peaceful Taste on WhatsApp with your preferred meals, number of people, delivery area, and schedule. We will explain the available subscription packages and confirm a price before you commit.',
      ],
    ],
  },
} as const;

export default function TrustPolicyPage({ type }: { type: keyof typeof policyPages }) {
  const page = policyPages[type];

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title={page.title} description={page.description} path={page.path} />
      <main className="py-12">
        <div className="container max-w-4xl">
          <div className="glass-panel rounded-[2rem] p-8 md:p-10">
            <p className="mb-3 inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-accent">
              {page.eyebrow}
            </p>
            <h1 className="text-4xl font-bold text-foreground">{page.title}</h1>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">{page.description}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link href="/shop" className="rounded-full bg-accent px-5 py-3 text-sm font-bold text-accent-foreground">Shop Products</Link>
              <Link href="/blog" className="rounded-full border border-accent/40 px-5 py-3 text-sm font-bold text-accent hover:bg-accent/10">Read Food Blog</Link>
            </div>

            <div className="mt-10 space-y-6">
              {page.sections.map(([title, body]) => (
                <section key={title} className="rounded-3xl border border-border bg-background/50 p-6">
                  <h2 className="text-xl font-semibold text-foreground">{title}</h2>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">{body}</p>
                </section>
              ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

