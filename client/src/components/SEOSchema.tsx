import { PEACEFUL_TASTE_CONTACT } from '@shared/orderReceipt';
import { businessProfile } from '@/lib/seoContent';

const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://peacefultaste.vercel.app';
const LOGO_URL = PEACEFUL_TASTE_CONTACT.logoUrl;
const SERVICE_AREAS = businessProfile.areas;

export function serializeJsonLd(value: unknown) {
  return (JSON.stringify(value) ?? 'null')
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function OrganizationSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Peaceful Taste",
    "url": SITE_URL,
    "logo": LOGO_URL,
    "description": "Order premium Nigerian parfaits, drinks, pastries, cakes, soups, and event trays from Peaceful Taste.",
    "sameAs": [
      "https://wa.me/2349022621323",
      "https://instagram.com/peacefultaste",
      "https://facebook.com/peacefultaste",
      "https://tiktok.com/@peacefultaste_"
    ],
    "contactPoint": {
      "@type": "ContactPoint",
      "contactType": "Customer Service",
      "telephone": "+234-902-262-1323",
      "email": "queenofpeace323@gmail.com",
      "areaServed": SERVICE_AREAS,
      "availableLanguage": ["English"]
    },
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Gasline, Lagos-Ibadan Expressway",
      "addressLocality": "Magboro",
      "addressRegion": "Ogun State",
      "addressCountry": "NG"
    }
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

export function LocalBusinessSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": "Peaceful Taste",
    "image": LOGO_URL,
    "description": "Peaceful Taste is a Nigerian food delivery, cakes, parfait, yoghurt, drinks, pastries, Nigerian meals, soups, and catering business serving Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes.",
    "url": SITE_URL,
    "telephone": "+234-902-262-1323",
    "email": "queenofpeace323@gmail.com",
    "address": {
      "@type": "PostalAddress",
      "streetAddress": "Gasline, Lagos-Ibadan Expressway",
      "addressLocality": "Magboro",
      "addressRegion": "Ogun State",
      "addressCountry": "NG"
    },
    "areaServed": SERVICE_AREAS,
    "servesCuisine": ["Nigerian", "Cakes", "Parfait", "Yoghurt", "Pastries", "Soups", "Rice meals"],
    "knowsAbout": ["Food delivery", "Cakes", "Fruit parfait", "Yoghurt", "Zobo", "Tiger nut drink", "Nigerian meals", "Catering"],
    "priceRange": "NGN 1500-78000",
    "openingHoursSpecification": [
      { "@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "08:00", "closes": "20:00" },
      { "@type": "OpeningHoursSpecification", "dayOfWeek": "Saturday", "opens": "09:00", "closes": "21:00" },
      { "@type": "OpeningHoursSpecification", "dayOfWeek": "Sunday", "opens": "10:00", "closes": "18:00" }
    ]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

export function ProductSchema({ name, price, image, description, url }: { name: string; price: number; image: string; description: string; url?: string }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": name,
    "description": description,
    "image": image,
    "brand": {
      "@type": "Brand",
      "name": "Peaceful Taste"
    },
    "areaServed": SERVICE_AREAS,
    "mainEntityOfPage": url || SITE_URL,
    "offers": {
      "@type": "Offer",
      "url": url || `${SITE_URL}/shop`,
      "priceCurrency": "NGN",
      "price": price.toString(),
      "availability": "https://schema.org/InStock",
      "seller": {
        "@type": "Organization",
        "name": "Peaceful Taste"
      }
    }
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

export function ItemListSchema({
  name,
  description,
  url,
  items,
}: {
  name: string;
  description: string;
  url: string;
  items: Array<{ name: string; url: string; image?: string; description?: string; position?: number }>;
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "name": name,
    "description": description,
    "url": url,
    "numberOfItems": items.length,
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": item.position || index + 1,
      "url": item.url,
      "item": {
        "@type": "Product",
        "name": item.name,
        "url": item.url,
        ...(item.image ? { "image": item.image } : {}),
        ...(item.description ? { "description": item.description } : {}),
        "brand": {
          "@type": "Brand",
          "name": "Peaceful Taste"
        }
      }
    }))
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

export function BlogSchema({
  posts = [],
}: {
  posts?: Array<{ title: string; slug: string; excerpt?: string; publishedAt?: string }>;
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "Blog",
    "name": "Peaceful Taste Food Blog",
    "description": "Helpful Nigerian food, nutrition, ordering, delivery, and lifestyle articles from Peaceful Taste.",
    "url": `${SITE_URL}/blog`,
    "publisher": {
      "@type": "Organization",
      "name": "Peaceful Taste",
      "logo": {
        "@type": "ImageObject",
        "url": LOGO_URL
      }
    },
    "blogPost": posts.slice(0, 12).map((post) => ({
      "@type": "BlogPosting",
      "headline": post.title,
      "description": post.excerpt,
      "url": `${SITE_URL}/blog/${post.slug}`,
      "datePublished": post.publishedAt,
      "author": {
        "@type": "Organization",
        "name": "Peaceful Taste"
      }
    }))
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

export function BlogPostingSchema({
  title,
  description,
  slug,
  image,
  publishedAt,
  updatedAt,
}: {
  title: string;
  description: string;
  slug: string;
  image?: string;
  publishedAt?: string;
  updatedAt?: string;
}) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    "headline": title,
    "description": description,
    "url": `${SITE_URL}/blog/${slug}`,
    "mainEntityOfPage": `${SITE_URL}/blog/${slug}`,
    "image": image || LOGO_URL,
    "datePublished": publishedAt || updatedAt,
    "dateModified": updatedAt || publishedAt,
    "author": {
      "@type": "Organization",
      "name": "Peaceful Taste"
    },
    "publisher": {
      "@type": "Organization",
      "name": "Peaceful Taste",
      "logo": {
        "@type": "ImageObject",
        "url": LOGO_URL
      }
    }
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

export function BreadcrumbSchema({ items }: { items: Array<{ name: string; url: string }> }) {
  const schema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url
    }))
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

export function FAQSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": [
      {
        "@type": "Question",
        "name": "What delivery areas do you serve?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Peaceful Taste supports next-day delivery to Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and selected Lagos routes. Delivery fees are shown during checkout after the delivery location is selected."
        }
      },
      {
        "@type": "Question",
        "name": "How do I place an order?",
        "acceptedAnswer": {
          "@type": "Answer",
            "text": "Browse our products, add items to your cart, proceed to checkout, select your delivery location, and pay via bank transfer or Flutterwave. We'll send you WhatsApp confirmation."
        }
      },
      {
        "@type": "Question",
        "name": "What payment methods do you accept?",
        "acceptedAnswer": {
          "@type": "Answer",
            "text": `We accept bank transfers to ${PEACEFUL_TASTE_CONTACT.bankName} (${PEACEFUL_TASTE_CONTACT.accountNumber}) and direct Flutterwave checkout. Payment confirmation upload is required for order confirmation.`
        }
      },
      {
        "@type": "Question",
        "name": "Do you offer bulk orders?",
        "acceptedAnswer": {
          "@type": "Answer",
          "text": "Yes. We offer 10% discount on orders of 6 or more items. Contact us via WhatsApp for custom catering packages."
        }
      }
    ]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}

export function WebsiteSchema() {
  const schema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "Peaceful Taste",
    "url": SITE_URL,
    "description":
      "Peaceful Taste online store for Nigerian parfaits, drinks, pastries, cakes, soups, and trays.",
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(schema) }}
    />
  );
}
