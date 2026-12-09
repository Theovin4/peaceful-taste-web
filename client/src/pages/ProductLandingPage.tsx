import Breadcrumb from '@/components/Breadcrumb';
import PageMeta from '@/components/PageMeta';
import ProductVisual from '@/components/ProductVisual';
import { BreadcrumbSchema, ProductSchema, serializeJsonLd } from '@/components/SEOSchema';
import { Button } from '@/components/ui/button';
import { useCatalog } from '@/hooks/useCatalog';
import { findCatalogProductForSeoSlug, productHasRealImage } from '@/lib/productImageMatching';
import { SITE_URL, WHATSAPP_URL, businessProfile, chefRecommendations, formatNaira, googleReviews, nutritionGuides, seoProducts } from '@/lib/seoContent';
import type { ReactNode } from 'react';
import { Star } from 'lucide-react';
import { useLocation } from 'wouter';

export default function ProductLandingPage({ slug }: { slug: string }) {
  const [, setLocation] = useLocation();
  const { products: catalogProducts } = useCatalog();
  const product = seoProducts.find((item) => item.slug === slug) ?? seoProducts[0];
  const nutrition = nutritionGuides[product.slug] ?? nutritionGuides[product.categorySlug];
  const chefRecommendation = chefRecommendations.find((recommendation) => recommendation.slug === product.slug);
  const catalogProduct = findCatalogProductForSeoSlug(catalogProducts, product.slug);
  const visualProduct = catalogProduct ?? {
    id: product.slug,
    name: product.name,
    categoryId: product.categorySlug,
    price: product.price,
    image: '',
    description: product.description,
    isActive: true,
  };
  const schemaImage = productHasRealImage(catalogProduct) ? catalogProduct!.image : product.image;
  const relatedProducts = product.related
    .map((relatedSlug) => seoProducts.find((item) => item.slug === relatedSlug))
    .filter(Boolean)
    .slice(0, 3);
  const productFaqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: product.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title={product.seoTitle || `${product.name} | Peaceful Taste Nigerian Food Delivery`}
        description={product.metaDescription || product.description}
        path={`/products/${product.slug}`}
        image={schemaImage}
      />
      <ProductSchema name={product.name} price={product.price} image={schemaImage} description={product.longDescription} url={`${SITE_URL}/products/${product.slug}`} />
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: SITE_URL },
          { name: product.categoryName, url: `${SITE_URL}/${product.categorySlug}` },
          { name: product.name, url: `${SITE_URL}/products/${product.slug}` },
        ]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(productFaqSchema) }} />
      <Breadcrumb items={[{ label: product.categoryName, href: `/${product.categorySlug}` }, { label: product.name }]} />

      <main className="py-10 md:py-14">
        <div className="container grid gap-8 lg:grid-cols-[1fr_0.95fr] lg:items-start">
          <section className="glass-panel overflow-hidden rounded-[2rem]" aria-label={`${product.name} product image`}>
            <ProductVisual product={visualProduct} variant="hero" className="h-80 border-0 md:h-[32rem]" />
          </section>

          <section className="glass-panel rounded-[2rem] p-6 md:p-8">
            <p className="mb-3 inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-accent">
              {product.categoryName}
            </p>
            <h1 className="text-4xl font-bold text-foreground md:text-5xl">{product.name}</h1>
            <p className="mt-4 text-lg font-bold text-accent">From {formatNaira(product.price)}</p>
            <p className="mt-5 text-sm leading-7 text-muted-foreground">{product.longDescription}</p>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              Available for {businessProfile.areas.join(', ')} with Peaceful Taste next-day delivery planning.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button className="btn-primary rounded-full px-6 py-6" onClick={() => setLocation('/shop')}>
                Order from Shop
              </Button>
              <a className="rounded-full border border-accent/40 px-6 py-3 text-center text-sm font-semibold text-accent transition hover:bg-accent/10" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                Order on WhatsApp
              </a>
            </div>
          </section>
        </div>

        <section className="container mt-10 grid gap-6 lg:grid-cols-2">
          {product.sizes?.length ? (
            <InfoCard title="Available Sizes and Portions">
              <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                {product.sizes.map((size) => (
                  <li key={size}>- {size}</li>
                ))}
              </ul>
            </InfoCard>
          ) : null}

          <InfoCard title="Ingredients">
            <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              {product.ingredients.map((ingredient) => (
                <li key={ingredient}>- {ingredient}</li>
              ))}
            </ul>
          </InfoCard>

          {nutrition ? (
            <InfoCard title="Nutritional Information">
              <p className="text-sm leading-7 text-muted-foreground">{nutrition.summary}</p>
              <ul className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
                {nutrition.highlights.map((highlight) => (
                  <li key={highlight}>- {highlight}</li>
                ))}
              </ul>
              <p className="mt-4 rounded-2xl border border-accent/20 bg-accent/10 p-4 text-sm leading-7 text-muted-foreground">
                {nutrition.note}
              </p>
            </InfoCard>
          ) : null}

          <InfoCard title="Best For">
            <ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              {product.bestFor.map((item) => (
                <li key={item}>- {item}</li>
              ))}
            </ul>
          </InfoCard>

          <InfoCard title="Storage and Freshness Notes">
            <p className="text-sm leading-7 text-muted-foreground">{product.storage}</p>
          </InfoCard>

          <InfoCard title="Delivery Information">
            <p className="text-sm leading-7 text-muted-foreground">{product.delivery}</p>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              Contact {businessProfile.name} on {businessProfile.phone} or {businessProfile.email} if your delivery area needs confirmation before checkout.
            </p>
          </InfoCard>

          <InfoCard title="Local Business Details">
            <dl className="grid gap-3 text-sm text-muted-foreground">
              <div>
                <dt className="font-semibold text-foreground">Business</dt>
                <dd>{businessProfile.name}</dd>
              </div>
              <div>
                <dt className="font-semibold text-foreground">Phone / WhatsApp</dt>
                <dd>{businessProfile.phone}</dd>
              </div>
              <div>
                <dt className="font-semibold text-foreground">Email</dt>
                <dd>{businessProfile.email}</dd>
              </div>
              <div>
                <dt className="font-semibold text-foreground">Service areas</dt>
                <dd>{businessProfile.areas.join(', ')}</dd>
              </div>
            </dl>
          </InfoCard>
          <InfoCard title={chefRecommendation ? chefRecommendation.title : 'Chef Recommendation'}>
            <p className="text-sm leading-7 text-muted-foreground">
              {chefRecommendation
                ? chefRecommendation.reason
                : `${product.name} is a practical Peaceful Taste choice when you want neat packaging, clear pricing, and a product that fits next-day delivery planning.`}
            </p>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              If you are unsure about size, flavour, spice level, protein choice, or delivery timing, ask on WhatsApp before checkout.
            </p>
          </InfoCard>
        </section>

        <section className="container mt-10">
          <div className="glass-panel rounded-[2rem] p-6 md:p-8">
            <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Need help ordering?</p>
                <h2 className="mt-3 text-3xl font-bold">Ask Peaceful Taste on WhatsApp</h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">
                  Confirm flavours, delivery location, bulk quantity, timing, or product availability before placing your order.
                </p>
              </div>
              <a className="rounded-full bg-accent px-6 py-4 text-center text-sm font-bold uppercase tracking-[0.14em] text-accent-foreground transition hover:bg-[#e2bc83]" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                Order on WhatsApp
              </a>
            </div>
          </div>
        </section>

        <section className="container mt-10 grid gap-6 lg:grid-cols-2">
          <InfoCard title="Customer Notes">
            <p className="text-sm leading-7 text-muted-foreground">{product.reviewNote}</p>
            <div className="mt-5 grid gap-4">
              {googleReviews.map((review) => (
                <article key={`${product.slug}-${review.name}`} className="rounded-3xl border border-border bg-background/50 p-4">
                  <div className="mb-3 flex gap-1" role="img" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star key={index} className={`h-4 w-4 ${index < review.rating ? 'fill-current text-accent' : 'text-muted-foreground/40'}`} />
                    ))}
                  </div>
                  <p className="text-sm leading-7 text-muted-foreground">"{review.text}"</p>
                  <p className="mt-3 text-sm font-semibold text-foreground">{review.name}</p>
                  <p className="text-xs text-muted-foreground">{review.source}</p>
                </article>
              ))}
            </div>
          </InfoCard>

          <InfoCard title="Product FAQ">
            <div className="space-y-4">
              {product.faqs.map((faq) => (
                <div key={faq.question}>
                  <h3 className="font-semibold text-foreground">{faq.question}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{faq.answer}</p>
                </div>
              ))}
            </div>
          </InfoCard>
        </section>

        <section className="container mt-10">
          <div className="glass-panel rounded-[2rem] p-6 md:p-8">
            <h2 className="text-2xl font-bold">Related Peaceful Taste Products</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {relatedProducts.map((related) => related && (
                <button key={related.slug} type="button" onClick={() => setLocation(`/products/${related.slug}`)} className="rounded-3xl border border-border bg-background/50 p-5 text-left transition hover:border-accent">
                  <p className="text-lg font-semibold text-foreground">{related.name}</p>
                  <p className="mt-2 text-sm text-muted-foreground">From {formatNaira(related.price)}</p>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="container mt-10">
          <div className="glass-panel rounded-[2rem] p-6 md:p-8">
            <h2 className="text-2xl font-bold text-foreground">Related Recipes and Food Guides</h2>
            <p className="mt-3 max-w-3xl text-sm leading-7 text-muted-foreground">
              Use the Peaceful Taste blog to learn about Nigerian food pairings, storage, delivery timing, and practical ways to enjoy {product.name.toLowerCase()} with other menu items.
            </p>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {[
                ['Food Blog', '/blog', 'Read practical food, nutrition, and delivery guides.'],
                  ['Shop Full Menu', '/shop', 'Compare available products before checkout.'],
                ['Delivery Policy', '/delivery-policy', 'Understand next-day delivery timing and locations.'],
              ].map(([label, href, detail]) => (
                <button key={href} type="button" onClick={() => setLocation(href)} className="rounded-3xl border border-border bg-background/50 p-5 text-left transition hover:border-accent">
                  <p className="text-lg font-semibold text-foreground">{label}</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{detail}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[2rem] border border-border bg-card/80 p-6 shadow-soft">
      <h2 className="text-2xl font-bold text-foreground">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}
