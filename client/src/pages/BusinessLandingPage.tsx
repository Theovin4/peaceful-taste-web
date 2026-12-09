import Breadcrumb from '@/components/Breadcrumb';
import PageMeta from '@/components/PageMeta';
import { BreadcrumbSchema, FAQSchema, LocalBusinessSchema, serializeJsonLd } from '@/components/SEOSchema';
import { Button } from '@/components/ui/button';
import {
  LOGO_URL,
  SITE_URL,
  WHATSAPP_URL,
  businessProfile,
  googleReviews,
  landingPageContent,
} from '@/lib/seoContent';
import { ArrowRight, BadgeCheck, Building2, MessageCircle, Star, Utensils } from 'lucide-react';
import { useLocation } from 'wouter';

type LandingType = keyof typeof landingPageContent;

export default function BusinessLandingPage({ type }: { type: LandingType }) {
  const [, setLocation] = useLocation();
  const page = landingPageContent[type];
  const pagePath = `/${page.slug}`;
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: page.faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: { '@type': 'Answer', text: faq.answer },
    })),
  };

  return (
    <div className="min-h-screen bg-background">
      <PageMeta title={page.title} description={page.metaDescription} path={pagePath} image={LOGO_URL} />
      <LocalBusinessSchema />
      <FAQSchema />
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: SITE_URL },
          { name: page.title, url: `${SITE_URL}${pagePath}` },
        ]}
      />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(faqSchema) }} />
      <Breadcrumb items={[{ label: page.title }]} />

      <main className="py-10 md:py-14">
        <section className="container grid gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div className="glass-panel rounded-[2rem] p-6 md:p-10">
            <p className="mb-4 inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-accent">
              {page.eyebrow}
            </p>
            <h1 className="max-w-4xl text-4xl font-bold text-foreground md:text-6xl">{page.hero}</h1>
            <p className="mt-5 max-w-3xl text-base leading-8 text-muted-foreground">{page.intro}</p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-4 text-sm font-bold uppercase tracking-[0.14em] text-accent-foreground transition hover:bg-[#e2bc83]" href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
                <MessageCircle className="h-4 w-4" /> Plan on WhatsApp
              </a>
              <Button onClick={() => setLocation('/shop')} variant="outline" className="rounded-full border-accent/40 bg-card/30 px-6 py-6 text-accent hover:bg-accent/10">
                View Products <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <aside className="rounded-[2rem] border border-accent/20 bg-gradient-to-br from-accent/20 via-card/90 to-primary/10 p-6 shadow-soft">
            <div className="mb-6 flex items-center gap-4">
              <img src={LOGO_URL} alt="Peaceful Taste logo" className="h-16 w-16 rounded-2xl border border-accent/20 object-cover" loading="eager" decoding="async" />
              <div>
                <p className="text-sm font-bold text-foreground">{businessProfile.name}</p>
                <p className="text-xs text-muted-foreground">{businessProfile.phone}</p>
              </div>
            </div>
            <div className="grid gap-4">
              {[
                ['Service areas', businessProfile.areas.join(', ')],
                ['Contact email', businessProfile.email],
                ['Address', businessProfile.address],
              ].map(([label, value]) => (
                <div key={label} className="rounded-3xl border border-border bg-background/55 p-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{label}</p>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{value}</p>
                </div>
              ))}
            </div>
          </aside>
        </section>

        <section className="container mt-10 grid gap-6 md:grid-cols-3">
          {page.sections.map(([title, copy]) => (
            <article key={title} className="rounded-[2rem] border border-border bg-card/80 p-6 shadow-soft">
              <BadgeCheck className="mb-4 h-8 w-8 text-accent" />
              <h2 className="text-2xl font-bold text-foreground">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{copy}</p>
            </article>
          ))}
        </section>

        <section className="container mt-10">
          <div className="glass-panel rounded-[2rem] p-6 md:p-8">
            <div className="mb-6 flex items-center gap-3">
              {type === 'corporate' ? <Building2 className="h-8 w-8 text-accent" /> : <Utensils className="h-8 w-8 text-accent" />}
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Popular request types</p>
                <h2 className="text-2xl font-bold text-foreground">Built for real Nigerian ordering needs</h2>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {page.packages.map((item) => (
                <div key={item} className="rounded-3xl border border-border bg-background/50 p-5">
                  <p className="font-semibold text-foreground">{item}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="container mt-10 grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-[2rem] border border-border bg-card/80 p-6 shadow-soft">
            <h2 className="text-2xl font-bold text-foreground">How to place a request</h2>
            <ol className="mt-5 space-y-4 text-sm leading-7 text-muted-foreground">
              <li>1. Send the date, location, product list, guest count, and budget range on WhatsApp.</li>
              <li>2. Peaceful Taste confirms availability, timing, delivery details, and payment instructions.</li>
              <li>3. Your order is prepared, packed, and dispatched according to the confirmed details.</li>
            </ol>
          </div>

          <div className="rounded-[2rem] border border-border bg-card/80 p-6 shadow-soft">
            <h2 className="text-2xl font-bold text-foreground">Real Google review proof</h2>
            <div className="mt-5 grid gap-4 md:grid-cols-2">
              {googleReviews.slice(0, 2).map((review) => (
                <article key={`${page.slug}-${review.name}`} className="rounded-3xl border border-border bg-background/50 p-4">
                  <div className="mb-3 flex gap-1" role="img" aria-label={`${review.rating} out of 5 stars`}>
                    {Array.from({ length: 5 }).map((_, index) => (
                      <Star key={`${review.name}-${index}`} className={`h-4 w-4 ${index < review.rating ? 'fill-current text-accent' : 'text-muted-foreground/40'}`} />
                    ))}
                  </div>
                  <p className="text-sm leading-7 text-muted-foreground">"{review.text}"</p>
                  <p className="mt-3 text-sm font-semibold text-foreground">{review.name}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="container mt-10">
          <div className="glass-panel rounded-[2rem] p-6 md:p-8">
            <h2 className="text-2xl font-bold text-foreground">Frequently asked questions</h2>
            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {page.faqs.map((faq) => (
                <article key={faq.question} className="rounded-3xl border border-border bg-background/50 p-5">
                  <h3 className="font-semibold text-foreground">{faq.question}</h3>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">{faq.answer}</p>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
