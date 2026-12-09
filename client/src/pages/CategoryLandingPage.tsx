import Breadcrumb from '@/components/Breadcrumb';
import PageMeta from '@/components/PageMeta';
import ProductVisual from '@/components/ProductVisual';
import { BreadcrumbSchema, serializeJsonLd } from '@/components/SEOSchema';
import { Button } from '@/components/ui/button';
import { useCatalog } from '@/hooks/useCatalog';
import { findCatalogProductForSeoSlug } from '@/lib/productImageMatching';
import { SITE_URL, WHATSAPP_URL, businessProfile, categoryFaqs, formatNaira, googleReviews, seoCategories, seoProducts } from '@/lib/seoContent';
import { Star } from 'lucide-react';
import { useLocation } from 'wouter';

export default function CategoryLandingPage({ slug }: { slug: string }) {
  const [, setLocation] = useLocation();
  const { products: catalogProducts } = useCatalog();
  const category = seoCategories.find((item) => item.slug === slug) ?? seoCategories[0];
  const products = category.productSlugs
    .map((productSlug) => seoProducts.find((product) => product.slug === productSlug))
    .filter(Boolean);
  const faqs = categoryFaqs[category.slug] ?? [];
  const categoryFaqSchema = faqs.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }
    : null;

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title={category.title} description={category.description} path={`/${category.slug}`} />
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: SITE_URL },
          { name: category.name, url: `${SITE_URL}/${category.slug}` },
        ]}
      />
      {categoryFaqSchema ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(categoryFaqSchema) }} />
      ) : null}
      <Breadcrumb items={[{ label: category.name }]} />

      <main className="py-10 md:py-14">
        <section className="container">
          <div className="glass-panel rounded-[2rem] p-6 md:p-10">
            <p className="mb-3 inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-accent">
              Peaceful Taste Category
            </p>
            <h1 className="max-w-4xl text-4xl font-bold text-foreground md:text-5xl">{category.title}</h1>
            <p className="mt-5 max-w-3xl text-sm leading-7 text-muted-foreground">{category.intro}</p>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">{category.details}</p>
            <p className="mt-4 max-w-3xl text-sm leading-7 text-muted-foreground">
              Peaceful Taste supports {businessProfile.areas.join(', ')} with verified business contact details: {businessProfile.phone} and {businessProfile.email}.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <Button className="btn-primary rounded-full px-6 py-6" onClick={() => setLocation('/shop')}>
                Shop All Products
              </Button>
              <a className="rounded-full border border-accent/40 px-6 py-3 text-center text-sm font-semibold text-accent transition hover:bg-accent/10" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                Ask on WhatsApp
              </a>
            </div>
          </div>
        </section>

        <section className="container mt-10 grid gap-6 lg:grid-cols-2">
          <section className="rounded-[2rem] border border-border bg-card/80 p-6 shadow-soft">
            <h2 className="text-2xl font-bold">Best For</h2>
            <ul className="mt-4 grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">
              {category.bestFor.map((item) => (
                <li key={item}>- {item}</li>
              ))}
            </ul>
          </section>
          <section className="rounded-[2rem] border border-border bg-card/80 p-6 shadow-soft">
            <h2 className="text-2xl font-bold">Delivery Notes</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">{category.delivery}</p>
          </section>
          <section className="rounded-[2rem] border border-border bg-card/80 p-6 shadow-soft">
            <h2 className="text-2xl font-bold">Peaceful Taste Local Details</h2>
            <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
              <li>Business name: {businessProfile.name}</li>
              <li>Phone / WhatsApp: {businessProfile.phone}</li>
              <li>Email: {businessProfile.email}</li>
              <li>Address: {businessProfile.address}</li>
              <li>Service areas: {businessProfile.areas.join(', ')}</li>
            </ul>
          </section>
          <section className="rounded-[2rem] border border-accent/20 bg-gradient-to-br from-accent/15 via-card/80 to-primary/10 p-6 shadow-soft">
            <h2 className="text-2xl font-bold">Why Customers Order This Category</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              Customers choose {category.name.toLowerCase()} when they want clear pricing, reliable next-day planning, neat packaging, and quick WhatsApp support before checkout.
            </p>
            <a className="mt-5 inline-flex rounded-full bg-accent px-5 py-3 text-sm font-bold text-accent-foreground transition hover:bg-[#e2bc83]" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
              Ask a question on WhatsApp
            </a>
          </section>
        </section>

        <section className="container mt-10">
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {products.map((product) => {
              if (!product) return null;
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

              return (
                <article key={product.slug} className="product-card overflow-hidden rounded-[2rem] bg-card">
                  <ProductVisual product={visualProduct} variant="card" className="h-52 rounded-none border-0" />
                  <div className="p-5">
                    <h2 className="text-2xl font-bold text-foreground">{product.name}</h2>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{product.description}</p>
                    <p className="mt-4 font-bold text-accent">From {formatNaira(product.price)}</p>
                    <button type="button" onClick={() => setLocation(`/products/${product.slug}`)} className="mt-5 rounded-full border border-accent/40 px-5 py-2 text-sm font-semibold text-accent transition hover:bg-accent/10">
                      View Product Details
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {faqs.length ? (
          <section className="container mt-10">
            <div className="glass-panel rounded-[2rem] p-6 md:p-8">
              <div className="mb-6">
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Category FAQ</p>
                <h2 className="mt-3 text-2xl font-bold text-foreground">Questions customers ask before ordering {category.name.toLowerCase()}</h2>
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                {faqs.map((faq) => (
                  <article key={faq.question} className="rounded-3xl border border-border bg-background/50 p-5">
                    <h3 className="font-semibold text-foreground">{faq.question}</h3>
                    <p className="mt-3 text-sm leading-7 text-muted-foreground">{faq.answer}</p>
                  </article>
                ))}
              </div>
            </div>
          </section>
        ) : null}

        <section className="container mt-10">
          <div className="glass-panel rounded-[2rem] p-6 md:p-8">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Google Business Profile Reviews</p>
              <h2 className="mt-3 text-2xl font-bold text-foreground">What Peaceful Taste Customers Say</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {googleReviews.map((review) => (
                <article key={`${category.slug}-${review.name}`} className="rounded-3xl border border-border bg-background/50 p-4">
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
          </div>
        </section>
      </main>
    </div>
  );
}
