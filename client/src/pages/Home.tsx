import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { useLocation } from 'wouter';
import { ArrowRight, Camera, Clock, Leaf, MessageCircle, Shield, ShoppingBag, Sparkles, Star, Trophy, Utensils } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useCatalog } from '@/hooks/useCatalog';
import { formatNaira } from '@/lib/format';
import ProductVisual from '@/components/ProductVisual';
import PageMeta from '@/components/PageMeta';
import LazySection from '@/components/LazySection';
import {
  WHATSAPP_URL,
  chefRecommendations,
  customerPhotoReviewMoments,
  googleReviews,
  seoProducts,
} from '@/lib/seoContent';
import { findCatalogProductForSeoSlug } from '@/lib/productImageMatching';
import { prefetchRoute } from '@/lib/routePrefetch';
import { isBusinessLogoImage } from '@/lib/imageGuards';
import { PEACEFUL_TASTE_CONTACT } from '@shared/orderReceipt';
import {
  FAQSchema,
  LocalBusinessSchema,
  OrganizationSchema,
  WebsiteSchema,
} from '@/components/SEOSchema';

const LimitedTimeOffers = lazy(() => import('@/components/LimitedTimeOffers'));
const NewsletterSignup = lazy(() => import('@/components/NewsletterSignup'));
const HomeBestSellersSection = lazy(
  () => import('@/components/home/HomeBestSellersSection')
);

export default function Home() {
  const [, setLocation] = useLocation();
  const { products, settings } = useCatalog();
  const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 4);
  const [featuredIndex, setFeaturedIndex] = useState(0);

  const featuredStoryProducts = useMemo(() => {
    const hasShowcaseImage = (product: (typeof products)[number]) => {
      const imageUrl = product.image?.trim();
      return Boolean(imageUrl) && !isBusinessLogoImage(imageUrl);
    };

    const storyIds = [
      settings?.featuredStoryProductId,
      ...(settings?.flashDealProductIds ?? []),
    ].filter((id, index, list): id is string => Boolean(id) && list.indexOf(id) === index);

    const selectedProducts = storyIds
      .map((productId) =>
        products.find((product) => product.id === productId && hasShowcaseImage(product))
      )
      .filter((product): product is (typeof products)[number] => Boolean(product));

    const imageProducts = products.filter(hasShowcaseImage);
    return selectedProducts.length > 0 ? selectedProducts : imageProducts;
  }, [products, settings?.featuredStoryProductId, settings?.flashDealProductIds]);

  const featuredProduct = featuredStoryProducts[featuredIndex] ?? featuredStoryProducts[0];
  const chefPickProducts = chefRecommendations.map((recommendation) => {
    const seoProduct = seoProducts.find((product) => product.slug === recommendation.slug);
    const catalogProduct = findCatalogProductForSeoSlug(products, recommendation.slug);
    return { recommendation, seoProduct, catalogProduct };
  });

  useEffect(() => {
    setFeaturedIndex(0);
  }, [featuredStoryProducts.length]);

  useEffect(() => {
    if (featuredStoryProducts.length <= 1) return;

    const interval = window.setInterval(() => {
      setFeaturedIndex((current) => (current + 1) % featuredStoryProducts.length);
    }, 60000);

    return () => window.clearInterval(interval);
  }, [featuredStoryProducts.length]);

  return (
    <main className="min-h-screen bg-background">
      <PageMeta
        title="Premium Nigerian Food Delivery in Lagos"
        description="Order Peaceful Taste parfaits, yoghurt, zobo, cakes, pastries, soups, and party rice with clear pricing, fast delivery support, and branded receipts."
        path="/"
        image={featuredProduct?.image}
      />
      <OrganizationSchema />
      <LocalBusinessSchema />
      <WebsiteSchema />
      <FAQSchema />

      <section className="relative overflow-hidden border-b border-accent/10 bg-[#101915] py-10 sm:py-14 lg:py-20">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_24%,rgba(214,169,109,0.12),transparent_36%),radial-gradient(circle_at_10%_85%,rgba(63,107,34,0.18),transparent_42%)]" />
        <div className="container">
          <div className="relative grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] xl:gap-16">
            <div className="animate-fade-in-up">
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.26em] text-accent">
                Peaceful Taste / Lagos and Ogun delivery
              </p>
              <h1 className="mb-5 max-w-2xl font-serif text-[clamp(2.8rem,5.5vw,5rem)] font-bold leading-[1.05] tracking-[-0.03em] text-foreground">
                Good food, thoughtfully made for your table.
              </h1>
              <p className="mb-7 max-w-xl text-base leading-7 text-foreground/70 sm:text-lg sm:leading-8">
                Nigerian meals, cakes, chilled drinks and sweet treats, prepared to order for delivery from Lagos through Arepo, Magboro and Ibafo to Mowe. Ask us on WhatsApp about subscription packages.
              </p>
              <div className="mb-8 flex flex-wrap gap-3">
                <Button
                  onClick={() => setLocation('/shop')}
                  onPointerEnter={() => prefetchRoute('/shop')}
                  onFocus={() => prefetchRoute('/shop')}
                  onTouchStart={() => prefetchRoute('/shop')}
                  className="btn-primary gap-2 text-white"
                >
                  Explore the menu <ArrowRight className="h-4 w-4" />
                </Button>
                <Button
                  onClick={() => setLocation('/blog')}
                  onPointerEnter={() => prefetchRoute('/blog')}
                  onFocus={() => prefetchRoute('/blog')}
                  onTouchStart={() => prefetchRoute('/blog')}
                  variant="outline"
                  className="border-accent/40 bg-card/30 text-accent hover:bg-accent/10"
                >
                  Read the food journal
                </Button>
                <Button
                  onClick={() => setLocation('/services')}
                  onPointerEnter={() => prefetchRoute('/services')}
                  onFocus={() => prefetchRoute('/services')}
                  onTouchStart={() => prefetchRoute('/services')}
                  variant="outline"
                  className="border-accent/25 text-foreground/80 hover:bg-accent/10 hover:text-accent"
                >
                  Catering & events
                </Button>
              </div>

              {featuredProduct && (
                <div className="max-w-2xl border-l-2 border-accent pl-5">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-[0.2em] text-accent">From today's menu</p>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h2 className="text-xl font-semibold text-foreground">{featuredProduct.name}</h2>
                      <p className="mt-2 text-sm leading-6 text-muted-foreground">{featuredProduct.description}</p>
                    </div>
                    <div className="flex-none text-left sm:text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Price</p>
                      <p className="text-xl font-bold text-foreground">{formatNaira(featuredProduct.price)}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div className="animate-fade-in-up lg:pt-2" style={{ animationDelay: '0.2s' }}>
              <div className="relative mx-auto w-full max-w-[36rem] lg:mr-0">
                {featuredProduct ? (
                  <ProductVisual product={featuredProduct} variant="hero" className="h-[320px] w-full rounded-[1.5rem] border border-accent/20 sm:h-[410px] lg:h-[480px]" />
                ) : (
                  <div className="glass-panel flex h-[300px] flex-col items-center justify-center rounded-[1.75rem] px-8 text-center sm:h-[360px] lg:h-[420px]">
                    <img
                      src={PEACEFUL_TASTE_CONTACT.logoUrl}
                      alt="Peaceful Taste"
                      className="h-24 w-24 rounded-3xl border border-accent/20 object-cover shadow-[0_24px_60px_rgba(0,0,0,0.28)]"
                      loading="eager"
                      decoding="async"
                    />
                    <p className="mt-6 text-xs font-semibold uppercase tracking-[0.28em] text-accent">
                      Peaceful Taste
                    </p>
                    <p className="mt-3 max-w-sm text-lg font-semibold text-foreground">
                      Browse the Peaceful Taste menu
                    </p>
                    <p className="mt-3 max-w-sm text-sm text-muted-foreground">
                      See the current selection, prices and delivery details.
                    </p>
                  </div>
                )}
                <div className="mt-4 flex items-center gap-3 border-l-2 border-accent/60 pl-4 text-sm text-foreground/75">
                  <Clock className="h-5 w-5 flex-none text-accent" aria-hidden="true" />
                  <p>Order ahead. Delivery and payment details are confirmed at checkout.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-accent/10 bg-[#151e1a] py-5">
        <div className="container grid gap-4 text-sm text-foreground/75 sm:grid-cols-3 sm:gap-6">
          <p className="flex items-center gap-3"><Clock className="h-5 w-5 flex-none text-accent" aria-hidden="true" /> Delivery within 12 to 24 hours after payment</p>
          <p className="flex items-center gap-3"><Shield className="h-5 w-5 flex-none text-accent" aria-hidden="true" /> Clear totals before you pay</p>
          <p className="flex items-center gap-3"><MessageCircle className="h-5 w-5 flex-none text-accent" aria-hidden="true" /> WhatsApp support for your order</p>
        </div>
      </section>

      <LazySection fallback={<div className="min-h-20 border-y border-border bg-card/30" />}>
        <Suspense fallback={<div className="min-h-20 border-y border-border bg-card/30" />}>
          <LimitedTimeOffers />
        </Suspense>
      </LazySection>

      <section className="content-auto-section border-y border-border bg-card/55 py-12 backdrop-blur-md">
        <div className="container">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div className="flex items-start gap-4">
              <Leaf className="mt-1 h-8 w-8 flex-shrink-0 text-accent" />
              <div>
                <h3 className="mb-2 font-semibold text-foreground">Fresh Preparation</h3>
                <p className="text-sm text-muted-foreground">
                  Orders are prepared with care, packed neatly, and handled with the delivery time in mind.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Shield className="mt-1 h-8 w-8 flex-shrink-0 text-accent" />
              <div>
                <h3 className="mb-2 font-semibold text-foreground">Clear Delivery Process</h3>
                <p className="text-sm text-muted-foreground">
                  Customers see transparent pricing, exact delivery details, and clear payment instructions.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-4">
              <Sparkles className="mt-1 h-8 w-8 flex-shrink-0 text-accent" />
              <div>
                <h3 className="mb-2 font-semibold text-foreground">Simple Ordering</h3>
                <p className="text-sm text-muted-foreground">
                  Browse products, add items to cart, choose a delivery area, and pay by Flutterwave or bank transfer.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <LazySection fallback={<div className="container min-h-[540px] py-16 md:py-24" />}>
        <Suspense fallback={<div className="container min-h-[540px] py-16 md:py-24" />}>
          <HomeBestSellersSection products={bestSellers} />
        </Suspense>
      </LazySection>

      <section className="content-auto-section py-16 md:py-24">
        <div className="container">
          <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-3 inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-accent">
                Chef recommendations
              </p>
              <h2 className="text-heading text-foreground">Easy picks for faster ordering</h2>
              <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
                These suggestions help customers choose quickly when they want breakfast, lunch, refreshment, or a simple office order.
              </p>
            </div>
            <Button onClick={() => setLocation('/shop')} className="btn-primary gap-2 text-white">
              View Full Menu <ShoppingBag className="h-4 w-4" />
            </Button>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {chefPickProducts.map(({ recommendation, seoProduct, catalogProduct }) => {
              const visualProduct = catalogProduct ?? {
                id: recommendation.slug,
                name: seoProduct?.name ?? recommendation.title,
                categoryId: seoProduct?.categorySlug ?? 'featured',
                price: seoProduct?.price ?? 0,
                image: '',
                description: seoProduct?.description ?? recommendation.reason,
                isActive: true,
              };

              return (
                <article key={recommendation.slug} className="product-card overflow-hidden rounded-[2rem] bg-card">
                  <div className="relative">
                    <ProductVisual product={visualProduct} variant="card" className="h-56 rounded-none border-0" />
                    <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-black text-accent-foreground">
                      <Trophy className="h-3.5 w-3.5" /> Chef Pick
                    </span>
                  </div>
                  <div className="p-6">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{recommendation.title}</p>
                    <h3 className="mt-2 text-2xl font-bold text-foreground">{seoProduct?.name ?? recommendation.slug}</h3>
                    <p className="mt-3 text-sm leading-7 text-muted-foreground">{recommendation.reason}</p>
                    {seoProduct ? (
                      <button type="button" onClick={() => setLocation(`/products/${seoProduct.slug}`)} className="mt-5 rounded-full border border-accent/40 px-5 py-2 text-sm font-semibold text-accent transition hover:bg-accent/10">
                        See details
                      </button>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="content-auto-section border-y border-border bg-card/45 py-16 md:py-20">
        <div className="container">
          <div className="mb-10 text-center">
            <p className="mb-3 inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-accent">
              Customer reviews
            </p>
            <h2 className="text-heading text-foreground">Real Google reviews from Peaceful Taste customers</h2>
            <p className="mx-auto mt-3 max-w-2xl text-lg text-muted-foreground">
              These reviews are shown with menu images so customers can explore products without exaggerated claims.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {customerPhotoReviewMoments.slice(0, 3).map((moment) => {
              const seoProduct = seoProducts.find((product) => product.slug === moment.productSlug);
              const catalogProduct = findCatalogProductForSeoSlug(products, moment.productSlug);
              const visualProduct = catalogProduct ?? {
                id: moment.productSlug,
                name: seoProduct?.name ?? moment.productName,
                categoryId: seoProduct?.categorySlug ?? 'review',
                price: seoProduct?.price ?? 0,
                image: '',
                description: seoProduct?.description ?? moment.text,
                isActive: true,
              };

              return (
                <article key={`${moment.name}-${moment.productSlug}`} className="overflow-hidden rounded-[2rem] border border-border bg-background/70">
                  <div className="relative">
                    <ProductVisual product={visualProduct} variant="card" className="h-52 rounded-none border-0" />
                    <span className="absolute left-4 top-4 inline-flex items-center gap-2 rounded-full bg-background/90 px-3 py-1 text-xs font-bold text-foreground">
                      <Camera className="h-3.5 w-3.5 text-accent" /> Product moment
                    </span>
                  </div>
                  <div className="p-5">
                    <div className="mb-3 flex gap-1" role="img" aria-label={`${moment.rating} out of 5 stars`}>
                      {Array.from({ length: 5 }).map((_, index) => (
                        <Star key={`${moment.name}-photo-star-${index}`} className={`h-4 w-4 ${index < moment.rating ? 'fill-current text-accent' : 'text-muted-foreground/40'}`} />
                      ))}
                    </div>
                    <p className="text-sm leading-7 text-muted-foreground">"{moment.text}"</p>
                    <p className="mt-4 text-sm font-bold text-foreground">{moment.name}</p>
                    <p className="text-xs text-muted-foreground">{moment.source} · {moment.productName}</p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="content-auto-section py-16 md:py-24">
        <div className="container">
          <div className="mb-12 text-center">
            <h2 className="text-heading mb-4 text-foreground">Verified Customer Reviews</h2>
            <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
              Real Google Business Profile reviews from Peaceful Taste customers.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {googleReviews.map((review, index) => (
              <div key={`${review.name}-${index}`} className="glass-panel rounded-2xl p-6" style={{ animationDelay: `${index * 0.1}s` }}>
                <div className="mb-4 flex gap-1" role="img" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-5 w-5 ${i < review.rating ? 'fill-current text-accent' : 'text-muted-foreground/40'}`}
                    />
                  ))}
                </div>
                <p className="mb-4 font-medium leading-relaxed text-card-foreground">"{review.text}"</p>
                <p className="font-semibold text-card-foreground">{review.name}</p>
                <p className="text-sm text-card-foreground/60">{review.source}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="content-auto-section py-16 md:py-24">
        <div className="container">
          <div className="grid grid-cols-1 items-center gap-12 md:grid-cols-2">
            <div>
              <h2 className="text-heading mb-6 text-foreground">Special Services</h2>
              <p className="mb-6 text-lg leading-relaxed text-muted-foreground">
                We also cater for events, bulk office orders, and custom dessert packages for celebrations.
              </p>
              <ul className="mb-8 space-y-4">
                {[
                  'Event Catering and Snack Platters',
                  'Bulk Orders for Businesses',
                  'Custom Dessert Packages',
                  'Corporate Gifting',
                ].map((service) => (
                  <li key={service} className="flex items-center gap-3">
                    <span className="h-2 w-2 flex-shrink-0 rounded-full bg-accent" />
                    <span className="text-foreground">{service}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Button onClick={() => setLocation('/catering')} className="btn-primary gap-2 text-white">
                  Catering Page <Utensils className="h-4 w-4" />
                </Button>
                <Button onClick={() => setLocation('/corporate-meals')} variant="outline" className="border-accent/40 bg-card/30 text-accent hover:bg-accent/10">
                  Corporate Meals
                </Button>
              </div>
            </div>

            <div className="glass-panel rounded-2xl p-8">
              <div className="flex aspect-square items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_top,rgba(214,169,109,0.16),transparent_35%),linear-gradient(180deg,#141b20,#0f1419)]">
                <div className="text-center">
                  <Sparkles className="mx-auto mb-4 h-16 w-16 text-accent" />
                  <p className="font-semibold text-foreground">Custom orders available</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <LazySection fallback={<div className="container min-h-[320px] py-16 md:py-24" />}>
        <Suspense fallback={<div className="container min-h-[320px] py-16 md:py-24" />}>
          <NewsletterSignup />
        </Suspense>
      </LazySection>

      <section className="content-auto-section py-12">
        <div className="container">
          <div className="glass-panel rounded-3xl px-6 py-10 text-center md:px-12">
            <h2 className="text-heading mb-4 text-foreground">Ready to Order?</h2>
            <p className="mb-6 text-lg text-muted-foreground">
              Browse the menu, choose your delivery area, and complete payment through Flutterwave or direct bank transfer.
            </p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row">
              <Button onClick={() => setLocation('/shop')} className="btn-primary gap-2 text-white">
                Shop Now <ArrowRight className="h-4 w-4" />
              </Button>
              <a className="inline-flex items-center justify-center gap-2 rounded-full border border-accent/40 px-6 py-3 text-sm font-semibold text-accent transition hover:bg-accent/10" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" /> Order on WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
