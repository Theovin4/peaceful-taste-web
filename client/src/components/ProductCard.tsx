import { useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { Product } from '@/lib/products';
import { useCart } from '@/contexts/CartContext';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { formatNaira } from '@/lib/format';
import ProductVisual from '@/components/ProductVisual';
import { chefRecommendations } from '@/lib/seoContent';

interface ProductCardProps {
  product: Product;
}

export default function ProductCard({ product }: ProductCardProps) {
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const isChefRecommended = chefRecommendations.some((recommendation) =>
    product.name.toLowerCase().includes(recommendation.slug.split('-').join(' '))
  );

  const handleAddToCart = () => {
    addItem(product, quantity);
    toast.success(`Added ${quantity} ${product.name} to cart!`);
    setQuantity(1);
  };

  return (
    <article className="product-card flex h-full flex-col overflow-hidden rounded-2xl border border-accent/15 bg-[#18211e]">
      <div className="relative h-64 overflow-hidden bg-secondary sm:h-72">
        <ProductVisual product={product} className="h-full w-full rounded-none border-0" />

        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          {product.isBestSeller && (
            <span className="rounded-full bg-primary px-3 py-1 text-xs font-bold text-white">
              Best Seller
            </span>
          )}
          {product.isNew && (
            <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground">
              New
            </span>
          )}
          {isChefRecommended && !product.isBestSeller && (
            <span className="rounded-full border border-accent/40 bg-background/90 px-3 py-1 text-xs font-bold text-accent">
              Chef Pick
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          {product.size && (
            <p className="mb-2 inline-flex rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">
              {product.size}
            </p>
          )}
          <h3 className="mb-2 text-xl leading-snug text-foreground">{product.name}</h3>
          <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">{product.description}</p>
        </div>

        <div className="mt-auto border-t border-accent/15 pt-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-accent">Price</p>
          <p className="mt-1 text-2xl font-bold text-foreground">{formatNaira(product.price)}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-accent/20 bg-background/60">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              aria-label={`Decrease quantity of ${product.name}`}
              disabled={quantity === 1}
              className="h-11 w-9 rounded-l-xl text-foreground transition-colors hover:bg-secondary disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              -
            </button>
            <output aria-label="Quantity" className="min-w-7 text-center text-sm font-semibold">{quantity}</output>
            <button
              type="button"
              onClick={() => setQuantity(quantity + 1)}
              aria-label={`Increase quantity of ${product.name}`}
              className="h-11 w-9 rounded-r-xl text-foreground transition-colors hover:bg-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              +
            </button>
          </div>
          <Button
            onClick={handleAddToCart}
            className="btn-primary min-h-11 flex-1 gap-2 px-3 text-white"
            aria-label={`Add ${product.name} to cart`}
          >
            <ShoppingCart className="h-4 w-4" />
            <span className="text-xs font-bold sm:text-sm">Add to cart</span>
          </Button>
        </div>
      </div>
    </article>
  );
}
