import { useMemo, useState } from 'react';
import { Search, Sparkles, X } from 'lucide-react';
import ProductCard from '@/components/ProductCard';
import Breadcrumb from '@/components/Breadcrumb';
import { useCatalog } from '@/hooks/useCatalog';
import PageMeta from '@/components/PageMeta';
import { BreadcrumbSchema, ItemListSchema } from '@/components/SEOSchema';
import { SITE_URL, WHATSAPP_URL } from '@/lib/seoContent';
import { Button } from '@/components/ui/button';
import { Link } from 'wouter';

type Category = 'all' | string;

export default function Shop() {
  const { categories, products, isLoading } = useCatalog();
  const [selectedCategory, setSelectedCategory] = useState<Category>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const orderedCategories = useMemo(() => {
    const quickMeals = categories.filter((category) => category.id === 'quick-meals');
    const otherCategories = categories.filter((category) => category.id !== 'quick-meals');
    return [...quickMeals, ...otherCategories];
  }, [categories]);

  const categoryOptions: { value: Category; label: string; description: string }[] = [
    { value: 'all', label: 'All Products', description: 'Everything available now' },
    ...orderedCategories.map((category) => ({
      value: category.id,
      label: category.name,
      description: category.description,
    })),
  ];

  const selectedCategoryMeta = categoryOptions.find((category) => category.value === selectedCategory) ?? categoryOptions[0];

  const filteredProducts = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return products.filter((product) => {
      if (selectedCategory !== 'all' && product.categoryId !== selectedCategory) {
        return false;
      }

      if (!normalizedQuery) return true;

      const categoryName = categories.find((category) => category.id === product.categoryId)?.name ?? '';
      return [
        product.name,
        product.description,
        product.size,
        categoryName,
      ].some((value) => value?.toLowerCase().includes(normalizedQuery));
    });
  }, [categories, products, searchQuery, selectedCategory]);

  return (
    <div className="min-h-screen bg-background">
      <PageMeta
        title="Shop Nigerian Parfaits, Drinks, Pastries, Cakes and Meals"
        description="Browse the full Peaceful Taste menu with branded parfaits, bottled drinks, cakes, pastries, soups, and rice trays available for Lagos-area delivery."
        path="/shop"
      />
      <BreadcrumbSchema
        items={[
          { name: 'Home', url: SITE_URL },
          { name: 'Shop', url: `${SITE_URL}/shop` },
        ]}
      />
      <ItemListSchema
        name="Peaceful Taste Shop Menu"
        description="Browse Peaceful Taste products including parfaits, yoghurt, zobo, tiger nut drink, pastries, cakes, soups, rice meals, spaghetti, pepper soup, snacks, and drinks."
        url={`${SITE_URL}/shop`}
        items={products.slice(0, 50).map((product, index) => ({
          name: product.name,
          description: product.description,
          image: product.image,
          url: `${SITE_URL}/shop`,
          position: index + 1,
        }))}
      />
      <Breadcrumb items={[{ label: 'Shop', href: '/shop' }]} />

      <section className="relative overflow-hidden border-b border-border py-14">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(214,169,109,0.12),transparent_24%),radial-gradient(circle_at_left,rgba(63,107,34,0.2),transparent_28%)]" />
        <div className="container relative">
          <p className="mb-4 text-xs font-semibold uppercase tracking-[0.24em] text-accent">
            Peaceful Taste / The menu
          </p>
          <h1 className="text-display mb-4 text-foreground">Find something good to eat.</h1>
          <p className="max-w-2xl text-lg text-muted-foreground">
            Explore Nigerian meals, pastries, cakes, parfaits and bottled drinks. Choose a category or search for what you have in mind. Delivery is calculated at checkout.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild className="btn-primary text-white">
              <Link href="/blog">Read Food Guides</Link>
            </Button>
            <Button asChild variant="outline" className="border-accent/40 bg-card/30 text-accent hover:bg-accent/10">
              <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>
            </Button>
            <Button asChild variant="outline" className="border-white/15 bg-white/5 text-foreground hover:bg-white/10">
              <a href="/peaceful-taste-product-menu.pdf" target="_blank" rel="noopener noreferrer">Download Product Menu</a>
            </Button>
          </div>
        </div>
      </section>

      <section className="py-9 md:py-14">
        <div className="container">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-4 lg:gap-8">
            <aside className="lg:order-1 lg:col-span-1">
              <div className="lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] lg:overflow-hidden lg:rounded-2xl lg:border lg:border-accent/15 lg:bg-card/60 lg:p-5">
                <div className="mb-3 flex items-center gap-3 lg:mb-5">
                  <Sparkles className="h-5 w-5 text-accent" />
                  <div>
                    <h2 className="font-semibold text-foreground">Categories</h2>
                  </div>
                </div>
                <div
                  className="shop-category-scroll flex gap-2 overflow-x-auto pb-2 lg:block lg:max-h-[calc(100vh-16rem)] lg:space-y-1 lg:overflow-x-hidden lg:overflow-y-auto lg:pb-0 lg:pr-2"
                  aria-label="Scrollable product categories"
                >
                  {categoryOptions.map((category) => {
                    const active = selectedCategory === category.value;

                    return (
                      <button
                        key={category.value}
                        onClick={() => setSelectedCategory(category.value)}
                        aria-pressed={active}
                        className={`shrink-0 rounded-full px-4 py-2 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent lg:w-full lg:rounded-xl lg:py-3 ${
                          active
                            ? 'bg-primary text-primary-foreground shadow-soft'
                            : 'bg-card/50 text-foreground hover:bg-accent/10 hover:text-accent'
                        }`}
                      >
                        <span className="block font-semibold">{category.label}</span>
                        <span className={`mt-1 hidden text-xs lg:block ${active ? 'text-primary-foreground/80' : 'text-muted-foreground'}`}>
                          {category.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </aside>

            <div className="lg:order-2 lg:col-span-3">
              <div className="glass-panel mb-8 rounded-3xl p-6">
                <div className="flex flex-col gap-5">
                  <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">Now viewing</p>
                      <h2 className="mt-2 text-2xl font-semibold text-foreground">{selectedCategoryMeta.label}</h2>
                      <p className="mt-2 text-sm text-muted-foreground">{selectedCategoryMeta.description}</p>
                    </div>
                    <p className="text-sm text-muted-foreground" aria-live="polite">
                      Showing {filteredProducts.length} product{filteredProducts.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                  <div>
                    <label htmlFor="product-search" className="mb-2 block text-sm font-semibold text-foreground">
                      Search the menu
                    </label>
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                      <input
                        id="product-search"
                        type="search"
                        value={searchQuery}
                        onChange={(event) => setSearchQuery(event.target.value)}
                        placeholder="Search cakes, parfait, yoghurt, drinks, meals..."
                        className="w-full rounded-2xl border border-border bg-background py-3 pl-12 pr-12 text-foreground outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear product search"
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-2 text-muted-foreground transition hover:bg-accent/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {isLoading ? (
                  Array.from({ length: 6 }).map((_, index) => (
                    <div key={index} className="glass-panel h-[430px] animate-pulse rounded-2xl" />
                  ))
                ) : filteredProducts.map((product, index) => (
                  <div key={product.id} className="animate-fade-in-up" style={{ animationDelay: `${index * 0.04}s` }}>
                    <ProductCard product={product} />
                  </div>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <div className="glass-panel mt-8 rounded-3xl p-10 text-center">
                  <p className="text-lg text-foreground">No products match your search.</p>
                  <p className="mt-2 text-sm text-muted-foreground">Try a shorter product name, clear the search, or choose another category.</p>
                  {(searchQuery || selectedCategory !== 'all') && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setSelectedCategory('all');
                      }}
                      className="mt-5 rounded-full border border-accent/40 px-5 py-2 text-sm font-semibold text-accent transition hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      Show all products
                    </button>
                  )}
                </div>
              )}

              <section className="mt-10 grid gap-5 md:grid-cols-2">
                <div className="glass-panel rounded-3xl p-6">
                  <h2 className="text-2xl font-bold text-foreground">Shop FAQ</h2>
                  <div className="mt-5 space-y-4 text-sm leading-7 text-muted-foreground">
                    <div>
                      <h3 className="font-semibold text-foreground">Can I order from any category?</h3>
                      <p>Yes. Add available products from different categories to your cart, then select your delivery location before payment.</p>
                    </div>
                    <div>
                      <h3 className="font-semibold text-foreground">When should I place my order?</h3>
                      <p>Place orders early because Peaceful Taste operates next-day delivery for freshness, preparation, packaging, and dispatch planning.</p>
                    </div>
                  </div>
                </div>
                <div className="glass-panel rounded-3xl p-6">
                  <h2 className="text-2xl font-bold text-foreground">More useful pages</h2>
                  <div className="mt-5 grid gap-3 text-sm">
                    <Link href="/delivery-policy" className="rounded-2xl border border-border bg-background/60 px-4 py-3 text-muted-foreground hover:border-accent hover:text-accent">Delivery Policy</Link>
                    <Link href="/faq" className="rounded-2xl border border-border bg-background/60 px-4 py-3 text-muted-foreground hover:border-accent hover:text-accent">Frequently Asked Questions</Link>
                    <Link href="/blog" className="rounded-2xl border border-border bg-background/60 px-4 py-3 text-muted-foreground hover:border-accent hover:text-accent">Food Blog</Link>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
