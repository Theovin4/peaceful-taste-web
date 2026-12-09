import { Link } from 'wouter';
import { trpc } from '@/lib/trpc';
import PageMeta from '@/components/PageMeta';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import AdSlot from '@/components/AdSlot';
import Breadcrumb from '@/components/Breadcrumb';
import ProductVisual from '@/components/ProductVisual';
import { BlogPostingSchema, BreadcrumbSchema } from '@/components/SEOSchema';
import { SITE_URL, WHATSAPP_URL } from '@/lib/seoContent';
import { buildArticleBlocks } from '@/lib/blogOptimization';
import { getArticleVisualFallback, getRelatedProductsForArticle } from '@/lib/blogRelatedProducts';
import { formatNaira } from '@/lib/format';
import { useCatalog } from '@/hooks/useCatalog';
import { getPublicBlogContent, getPublicBlogExcerpt, getPublicBlogTitle } from '@/lib/blogDisplay';

type BlogArticleProps = {
  slug: string;
};

export default function BlogArticle({ slug }: BlogArticleProps) {
  const { products } = useCatalog();
  const articleQuery = trpc.blog.getPublishedBySlug.useQuery(
    { slug },
    {
      retry: 1,
      refetchOnWindowFocus: false,
    }
  );

  if (articleQuery.isLoading) {
    return (
      <main className="container min-h-screen py-20">
        <Card className="glass-panel border-0 p-8 text-center">
          <p className="text-accent">Loading article...</p>
        </Card>
      </main>
    );
  }

  if (!articleQuery.data) {
    return (
      <main className="container min-h-screen py-20">
        <PageMeta title="Food Article Not Found" description="This Peaceful Taste food article is not available yet." path={`/blog/${slug}`} robots="noindex, follow" />
        <Card className="glass-panel border-0 p-8 text-center">
          <h1 className="text-3xl font-bold text-foreground">Article not found</h1>
          <p className="mt-3 text-muted-foreground">The article may still be in draft or awaiting approval.</p>
          <Button asChild className="btn-primary mt-6 text-white">
            <Link href="/blog">Back to Blog</Link>
          </Button>
        </Card>
      </main>
    );
  }

  const article = articleQuery.data;
  const publicTitle = getPublicBlogTitle(article.title);
  const publicExcerpt = getPublicBlogExcerpt(article.excerpt, article.title);
  const publicDescription = getPublicBlogExcerpt(article.metaDescription || article.excerpt, article.title);
  const contentBlocks = buildArticleBlocks(getPublicBlogContent(article.content));
  const relatedProducts = getRelatedProductsForArticle(products, article, 4);
  const fallbackVisualProduct = getArticleVisualFallback(products, article);
  const heroImage = article.featuredImage || fallbackVisualProduct?.image || '';
  const relatedLinks = [
    ['Shop fresh products', '/shop'],
    ['Fruit parfait', '/products/fruit-parfait'],
    ['Zobo drink', '/products/zobo'],
    ['Pastries', '/products/pastries'],
  ];

  return (
    <main className="min-h-screen bg-background">
      <PageMeta
        title={getPublicBlogTitle(article.seoTitle || publicTitle)}
        description={publicDescription || publicExcerpt}
        path={`/blog/${article.slug}`}
        image={heroImage || undefined}
      />
      <BlogPostingSchema
        title={publicTitle}
        description={publicDescription || publicExcerpt}
        slug={article.slug}
        image={heroImage || undefined}
        publishedAt={article.publishedAt}
        updatedAt={article.updatedAt}
      />
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: SITE_URL },
          { name: 'Food Blog', url: `${SITE_URL}/blog` },
          { name: publicTitle, url: `${SITE_URL}/blog/${article.slug}` },
        ]}
      />
      <Breadcrumb items={[{ label: 'Food Blog', href: '/blog' }, { label: publicTitle }]} />

      <article className="container py-16 md:py-24">
        <div className="mx-auto max-w-4xl">
          <p className="mb-4 inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-accent">
            {article.category}
          </p>
          <h1 className="text-4xl font-bold leading-tight text-foreground md:text-6xl">{publicTitle}</h1>
          <p className="mt-5 text-lg leading-8 text-muted-foreground md:text-xl">{publicExcerpt}</p>
          <p className="mt-4 text-xs uppercase tracking-[0.22em] text-muted-foreground">
            Updated {new Date(article.updatedAt).toLocaleDateString('en-NG')}
          </p>

          {heroImage ? (
            <figure className="mt-8 overflow-hidden rounded-[2rem] border border-border bg-card shadow-2xl shadow-black/20">
              <img
                src={heroImage}
                alt={article.imageAltText || fallbackVisualProduct?.imageAltText || article.title}
                className="aspect-[16/9] w-full object-cover"
                loading="eager"
                decoding="async"
                fetchPriority="high"
              />
              <figcaption className="border-t border-border bg-background/80 px-5 py-3 text-sm leading-6 text-muted-foreground">
                {article.imageAltText || fallbackVisualProduct?.name || 'Peaceful Taste food guide'}
              </figcaption>
            </figure>
          ) : fallbackVisualProduct ? (
            <ProductVisual
              product={fallbackVisualProduct}
              variant="hero"
              className="mt-8 h-80 border-0 shadow-2xl shadow-black/20"
            />
          ) : null}
        </div>

        <div className="mx-auto mt-10 grid max-w-6xl gap-8 lg:grid-cols-[1fr_320px]">
          <Card className="glass-panel border-0 p-6 md:p-10">
            <div className="space-y-7 text-[1.02rem] leading-8 text-muted-foreground md:text-lg md:leading-9">
              {contentBlocks.map((block, index) => {
                const key = `${article.slug}-${index}`;

                if (block.type === 'heading') {
                  const className =
                    block.level === 2
                      ? 'pt-3 text-2xl font-bold leading-tight text-foreground md:text-3xl'
                      : 'pt-2 text-xl font-bold leading-tight text-foreground md:text-2xl';
                  return block.level === 2 ? (
                    <h2 key={key} className={className} dangerouslySetInnerHTML={{ __html: block.html }} />
                  ) : (
                    <h3 key={key} className={className} dangerouslySetInnerHTML={{ __html: block.html }} />
                  );
                }

                if (block.type === 'list') {
                  const ListTag = block.ordered ? 'ol' : 'ul';
                  return (
                    <ListTag
                      key={key}
                      className={`space-y-4 rounded-3xl border border-border bg-background/50 p-5 leading-8 ${
                        block.ordered ? 'list-decimal pl-10' : 'list-disc pl-10'
                      }`}
                    >
                      {block.items.map((item, itemIndex) => (
                        <li key={`${key}-${itemIndex}`} className="pl-1 marker:text-accent" dangerouslySetInnerHTML={{ __html: item }} />
                      ))}
                    </ListTag>
                  );
                }

                if (block.type === 'quote') {
                  return (
                    <blockquote
                      key={key}
                      className="rounded-3xl border-l-4 border-accent bg-accent/10 px-5 py-4 font-medium text-foreground"
                      dangerouslySetInnerHTML={{ __html: block.html }}
                    />
                  );
                }

                if (block.type === 'image') {
                  return (
                    <figure key={key} className="overflow-hidden rounded-[2rem] border border-border bg-background/50">
                      <img
                        src={block.src}
                        alt={block.alt}
                        className="aspect-[16/9] w-full object-cover"
                        loading={index < 3 ? 'eager' : 'lazy'}
                        decoding="async"
                      />
                      {block.caption && (
                        <figcaption className="px-5 py-3 text-sm leading-6 text-muted-foreground">
                          {block.caption}
                        </figcaption>
                      )}
                    </figure>
                  );
                }

                return (
                  <p
                    key={key}
                    className="text-muted-foreground"
                    dangerouslySetInnerHTML={{ __html: block.html }}
                  />
                );
              })}
            </div>

            <div className="mt-10 rounded-3xl border border-accent/20 bg-accent/10 p-5">
              <h2 className="text-xl font-bold text-foreground">Want to order from Peaceful Taste?</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                All deliveries are next-day deliveries. Place your order early and contact us on WhatsApp if you need help choosing products.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Button asChild className="btn-primary text-white">
                  <Link href="/shop">Shop Products</Link>
                </Button>
                <Button asChild variant="outline" className="border-accent/40 bg-card/30 text-accent hover:bg-accent/10">
                  <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Order on WhatsApp</a>
                </Button>
              </div>
            </div>
          </Card>

          <aside className="space-y-6">
            <AdSlot />
            <Card className="glass-panel border-0 p-5">
              <h2 className="text-lg font-bold text-foreground">Related products with images</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Product picks connected to this article, using current menu images where available.
              </p>
              <div className="mt-4 space-y-4">
                {relatedProducts.map((product) => (
                  <Link
                    key={product.id}
                    href="/shop"
                    className="group block overflow-hidden rounded-3xl border border-border bg-background/60 hover:border-accent/50"
                  >
                    <ProductVisual product={product} variant="compact" className="h-28 rounded-none border-0" />
                    <div className="p-4">
                      <h3 className="font-bold text-foreground group-hover:text-accent">{product.name}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">{formatNaira(product.price)}</p>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="mt-5 space-y-2 border-t border-border pt-4">
                {relatedLinks.map(([label, href]) => (
                  <Link key={href} href={href} className="block text-sm font-semibold text-accent hover:underline">
                    {label}
                  </Link>
                ))}
              </div>
            </Card>
            <Card className="glass-panel border-0 p-5">
              <h2 className="text-lg font-bold text-foreground">Continue reading</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">
                Browse more Nigerian food guides or return to the shop to compare available products before checkout.
              </p>
              <div className="mt-4 grid gap-3">
                <Link href="/blog" className="rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm text-muted-foreground hover:border-accent/40 hover:text-accent">Blog Home</Link>
                <Link href="/shop" className="rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm text-muted-foreground hover:border-accent/40 hover:text-accent">Shop Menu</Link>
              </div>
            </Card>
          </aside>
        </div>
      </article>
    </main>
  );
}
