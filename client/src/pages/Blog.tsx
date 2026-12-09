import { Link } from 'wouter';
import { trpc } from '@/lib/trpc';
import PageMeta from '@/components/PageMeta';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import AdSlot from '@/components/AdSlot';
import Breadcrumb from '@/components/Breadcrumb';
import ProductVisual from '@/components/ProductVisual';
import { BlogSchema, BreadcrumbSchema } from '@/components/SEOSchema';
import { SITE_URL, WHATSAPP_URL } from '@/lib/seoContent';
import { getArticleVisualFallback } from '@/lib/blogRelatedProducts';
import { useCatalog } from '@/hooks/useCatalog';
import { getPublicBlogExcerpt, getPublicBlogTitle } from '@/lib/blogDisplay';

const fallbackPosts = [
  {
    slug: 'next-day-food-delivery-magboro-ibafo-mowe',
    title: 'How Peaceful Taste Next-Day Delivery Works',
    excerpt:
      'A simple guide to ordering fresh parfaits, drinks, pastries, cakes, and Nigerian meals for next-day delivery across Magboro, Ibafo, Mowe, Arepo, and selected Lagos routes.',
    category: 'Delivery Tips',
    publishedAt: new Date().toISOString(),
  },
  {
    slug: 'best-snacks-to-pair-with-zobo-yoghurt',
    title: 'Best Nigerian Snacks to Pair With Zobo, Yoghurt, and Tiger Nut Drink',
    excerpt:
      'Pair puff puff, meat pie, chin-chin, pastries, and parfait cups with chilled Nigerian drinks for office orders, home treats, and small gatherings.',
    category: 'Food Tips',
    publishedAt: new Date().toISOString(),
  },
];

export default function Blog() {
  const { products } = useCatalog();
  const articlesQuery = trpc.blog.listPublished.useQuery(undefined, {
    refetchOnWindowFocus: false,
  });
  const posts = (articlesQuery.data?.length ? articlesQuery.data : fallbackPosts).map((post) => ({
    ...post,
    title: getPublicBlogTitle(post.title),
    excerpt: getPublicBlogExcerpt(post.excerpt, post.title),
  }));

  return (
    <main className="min-h-screen bg-background">
      <PageMeta
        title="Peaceful Taste Food Blog"
        description="Read Peaceful Taste food tips, next-day delivery guides, Nigerian snack pairings, parfait ideas, drink guides, and local food updates for Magboro, Arepo, Ibafo, Mowe, and Lagos customers."
        path="/blog"
      />
      <BlogSchema posts={posts.map((post) => ({
        title: post.title,
        slug: post.slug,
        excerpt: post.excerpt,
        publishedAt: post.publishedAt,
      }))} />
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: SITE_URL },
          { name: 'Food Blog', url: `${SITE_URL}/blog` },
        ]}
      />
      <Breadcrumb items={[{ label: 'Food Blog', href: '/blog' }]} />

      <section className="container py-16 md:py-24">
        <div className="mx-auto max-w-4xl text-center">
          <p className="mb-4 inline-flex rounded-full border border-accent/20 bg-accent/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] text-accent">
            Peaceful Taste Blog
          </p>
          <h1 className="text-4xl font-bold leading-tight text-foreground md:text-6xl">
            Food tips, delivery guides, and Nigerian treats worth ordering early.
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-muted-foreground">
            Helpful articles for customers ordering parfaits, yoghurt, zobo, tiger nut drink, pastries, cakes, and cooked Nigerian meals across Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and Lagos.
          </p>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-muted-foreground">
            The blog supports better ordering decisions with practical food safety notes, storage tips, product pairings, delivery guidance, and Nigerian food culture content that connects naturally with the current Peaceful Taste menu.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button asChild className="btn-primary text-white">
              <Link href="/shop">Shop Products</Link>
            </Button>
            <Button asChild variant="outline" className="border-accent/40 bg-card/30 text-accent hover:bg-accent/10">
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Order on WhatsApp</a>
            </Button>
          </div>
        </div>
      </section>

      <section className="container pb-20">
        <AdSlot className="mb-8" />
        <div className="mb-8 grid gap-5 md:grid-cols-3">
          {[
            ['Fresh ordering advice', 'Learn when to order chilled drinks, parfait cups, pastries, cakes, and meals for next-day delivery.'],
            ['Product pairing ideas', 'Explore practical combinations like zobo with pastries, yoghurt with puff puff, and parfait for breakfast.'],
            ['Local food guidance', 'Read helpful notes for customers around Magboro, Arepo, Ibafo, Mowe, Lagos-Ibadan Expressway, and Lagos.'],
          ].map(([title, detail]) => (
            <article key={title} className="rounded-3xl border border-border bg-card/70 p-5">
              <h2 className="text-lg font-bold text-foreground">{title}</h2>
              <p className="mt-3 text-sm leading-7 text-muted-foreground">{detail}</p>
            </article>
          ))}
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          {posts.map((post) => {
            const featuredImage = 'featuredImage' in post && typeof post.featuredImage === 'string' ? post.featuredImage : '';
            const imageAltText = 'imageAltText' in post && typeof post.imageAltText === 'string' ? post.imageAltText : post.title;
            const visualFallbackProduct = getArticleVisualFallback(products, post);

            return (
            <Card key={post.slug} className="glass-panel overflow-hidden border-0">
              {featuredImage ? (
                <Link href={`/blog/${post.slug}`} className="block">
                  <img
                    src={featuredImage}
                    alt={imageAltText}
                    className="aspect-[16/9] w-full object-cover transition duration-500 hover:scale-[1.02]"
                    loading="lazy"
                    decoding="async"
                  />
                </Link>
              ) : visualFallbackProduct ? (
                <Link href={`/blog/${post.slug}`} className="block">
                  <ProductVisual
                    product={visualFallbackProduct}
                    variant="card"
                    className="h-56 rounded-none border-0"
                  />
                </Link>
              ) : null}
              <div className="p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-accent">{post.category}</p>
                <h2 className="mt-3 text-2xl font-bold text-foreground">
                  <Link href={`/blog/${post.slug}`} className="hover:text-accent">
                    {post.title}
                  </Link>
                </h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground">{post.excerpt}</p>
                <div className="mt-5 flex items-center justify-between gap-4">
                  <p className="text-xs text-muted-foreground">
                    {new Date(post.publishedAt || Date.now()).toLocaleDateString('en-NG', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                  <Button asChild variant="ghost" className="text-accent hover:bg-accent/10 hover:text-accent">
                    <Link href={`/blog/${post.slug}`}>Read article</Link>
                  </Button>
                </div>
              </div>
            </Card>
            );
          })}
        </div>
      </section>
    </main>
  );
}
