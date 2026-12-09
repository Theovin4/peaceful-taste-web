import { useEffect, useState } from 'react';
import type { Product } from '@/lib/products';
import { cn } from '@/lib/utils';
import { getProductFlavorNote, getProductVisualMeta } from '@/lib/productVisuals';
import { isBusinessLogoImage } from '@/lib/imageGuards';

type ProductVisualProps = {
  product: Product;
  className?: string;
  variant?: 'hero' | 'card' | 'compact';
};

export default function ProductVisual({
  product,
  className,
  variant = 'card',
}: ProductVisualProps) {
  const hero = variant === 'hero';
  const compact = variant === 'compact';
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = product.image?.trim() ?? '';
  const hasImage = Boolean(imageUrl) && !isBusinessLogoImage(imageUrl) && !imageFailed;
  const imageSource = getOptimizedImageSource(imageUrl, variant);
  const flavorNote = getProductFlavorNote(product);

  useEffect(() => {
    setImageFailed(false);
  }, [imageUrl]);

  return (
    <div
      className={cn(
        'relative isolate min-w-0 overflow-hidden rounded-[2rem] border border-white/10 bg-[linear-gradient(180deg,#11181d,#0c1216)]',
        hero ? 'min-h-[300px] sm:min-h-[360px] lg:min-h-[420px]' : compact ? 'min-h-[112px]' : 'min-h-[260px]',
        className
      )}
    >
      {hasImage ? (
        <img
          src={imageSource.src}
          srcSet={imageSource.srcSet}
          alt={`${product.name} - ${product.description}`}
          width={imageSource.width}
          height={imageSource.height}
          className="h-full w-full object-cover"
          loading={hero ? 'eager' : 'lazy'}
          fetchPriority={hero ? 'high' : 'auto'}
          decoding="async"
          sizes={
            hero
              ? '(max-width: 768px) 100vw, 50vw'
              : compact
                ? '96px'
                : '(max-width: 768px) 100vw, 25vw'
          }
          onError={() => setImageFailed(true)}
        />
      ) : (
        <DesignedProductFallback
          product={product}
          compact={compact}
          hero={hero}
          flavorNote={flavorNote}
        />
      )}

      <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.08),rgba(0,0,0,0.3))]" />

      <div
        className={cn(
          'absolute inset-x-0 top-0 z-10 flex items-start justify-between',
          compact ? 'p-2' : 'p-4'
        )}
      >
        <div>
          <p className={cn('font-semibold uppercase tracking-[0.24em] text-accent', compact ? 'text-[7px]' : 'text-[10px]')}>
            Peaceful Taste
          </p>
          <p
            className={cn(
              'mt-1 font-black leading-tight text-white',
              compact ? 'max-w-[5rem] text-[10px]' : hero ? 'max-w-xs text-3xl' : 'max-w-[12rem] text-lg'
            )}
          >
            {product.name}
          </p>
        </div>
        <div className={cn('rounded-full border border-accent/30 bg-black/35 px-3 py-1 font-semibold text-white/90', compact ? 'text-[7px]' : 'text-[10px]')}>
          {product.size || 'Fresh daily'}
        </div>
      </div>

      <div
        className={cn(
          'absolute inset-x-0 bottom-0 z-10 flex items-center justify-between rounded-t-[1.5rem] border-t border-white/10 bg-black/35 backdrop-blur-md',
          compact ? 'px-2 py-1' : 'px-4 py-3'
        )}
      >
        <div>
          <p className={cn('font-semibold text-white', compact ? 'text-[7px]' : 'text-[10px]')}>
            Peaceful Taste
          </p>
          <p className={cn('text-white/65', compact ? 'text-[6px]' : 'text-[10px]')}>
            Real product photo
          </p>
        </div>
      </div>
    </div>
  );
}

function DesignedProductFallback({
  product,
  compact,
  hero,
  flavorNote,
}: {
  product: Product;
  compact: boolean;
  hero: boolean;
  flavorNote: string;
}) {
  const meta = getProductVisualMeta(product);
  const palette = meta.palette;
  const garnish = palette.garnish;
  const isBowl = meta.packaging === 'bowl';
  const isBottle = meta.packaging === 'bottle';
  const isCup = meta.packaging === 'cup';
  const isCake = meta.packaging === 'cake';

  return (
    <div
      className="absolute inset-0 flex items-center justify-center px-5"
      style={{
        background: `radial-gradient(circle at 22% 18%, ${palette.highlight}38, transparent 28%), radial-gradient(circle at 80% 12%, ${palette.accentSoft}32, transparent 28%), linear-gradient(145deg, ${palette.depth}, #0d1317 70%)`,
      }}
      aria-label={`${product.name} branded Peaceful Taste product visual`}
    >
      <div
        className={cn(
          'relative flex items-center justify-center',
          compact ? 'h-20 w-20' : hero ? 'h-80 w-80 md:h-96 md:w-96' : 'h-56 w-56'
        )}
      >
        <div
          className="absolute inset-0 rounded-full blur-2xl"
          style={{ background: `${palette.accentSoft}38` }}
        />

        {isBottle && <BottleVisual palette={palette} compact={compact} />}
        {isCup && <CupVisual palette={palette} garnish={garnish} compact={compact} />}
        {isBowl && <BowlVisual palette={palette} garnish={garnish} compact={compact} />}
        {isCake && <CakeVisual palette={palette} garnish={garnish} compact={compact} />}
        {!isBottle && !isCup && !isBowl && !isCake && (
          <PastryVisual palette={palette} garnish={garnish} compact={compact} />
        )}

        {!compact && (
          <div className="absolute bottom-2 left-1/2 z-20 w-[82%] -translate-x-1/2 rounded-2xl border border-white/15 bg-black/35 px-4 py-3 text-center shadow-2xl backdrop-blur-md">
            <p className="text-[10px] font-black uppercase tracking-[0.24em] text-accent">
              {meta.sublabel}
            </p>
            <p className="mt-1 text-sm font-bold text-white">{flavorNote}</p>
          </div>
        )}
      </div>
    </div>
  );
}

function BottleVisual({ palette, compact }: { palette: ReturnType<typeof getProductVisualMeta>['palette']; compact: boolean }) {
  return (
    <div className={cn('relative z-10 rounded-[2rem] border border-white/35 bg-white/20 shadow-2xl backdrop-blur-sm', compact ? 'h-20 w-9' : 'h-64 w-24')}>
      <div className="absolute left-1/2 top-0 h-5 w-10 -translate-x-1/2 -translate-y-3 rounded-t-lg" style={{ background: palette.accent }} />
      <div className="absolute inset-x-2 top-12 rounded-xl border border-white/50 px-2 py-3 text-center" style={{ background: palette.shell }}>
        <p className="text-[8px] font-black uppercase leading-tight" style={{ color: palette.accent }}>
          Peaceful
        </p>
        <p className="text-[7px] font-black uppercase tracking-widest" style={{ color: palette.depth }}>
          Taste
        </p>
      </div>
      <div className="absolute inset-x-3 bottom-8 h-20 rounded-b-[1.5rem]" style={{ background: `linear-gradient(180deg, ${palette.shellSoft}, ${palette.highlight})` }} />
    </div>
  );
}

function CupVisual({ palette, garnish, compact }: { palette: ReturnType<typeof getProductVisualMeta>['palette']; garnish: string[]; compact: boolean }) {
  return (
    <div className={cn('relative z-10 rounded-b-[2.5rem] rounded-t-[1.4rem] border border-white/35 bg-white/20 shadow-2xl backdrop-blur-sm', compact ? 'h-20 w-16' : 'h-56 w-40')}>
      <div className="absolute -top-5 left-1/2 h-12 w-[110%] -translate-x-1/2 rounded-full border border-white/30 bg-white/20" />
      <div className="absolute inset-x-4 top-9 h-8 rounded-xl" style={{ background: garnish[0] }} />
      <div className="absolute inset-x-4 top-20 h-8 rounded-xl" style={{ background: palette.shellSoft }} />
      <div className="absolute inset-x-4 top-32 h-8 rounded-xl" style={{ background: garnish[1] }} />
      <div className="absolute inset-x-6 bottom-8 rounded-xl px-2 py-2 text-center" style={{ background: palette.shell }}>
        <p className="text-[8px] font-black uppercase" style={{ color: palette.accent }}>Peaceful Taste</p>
      </div>
    </div>
  );
}

function BowlVisual({ palette, garnish, compact }: { palette: ReturnType<typeof getProductVisualMeta>['palette']; garnish: string[]; compact: boolean }) {
  return (
    <div className={cn('relative z-10 rounded-[2rem] border border-white/45 bg-white/20 shadow-2xl backdrop-blur-sm', compact ? 'h-20 w-24' : 'h-44 w-64')}>
      <div className="absolute inset-x-5 top-5 h-20 rounded-[50%] border border-white/40" style={{ background: `radial-gradient(circle at 35% 35%, ${palette.highlight}, ${palette.accentSoft} 62%, ${palette.depth})` }}>
        {Array.from({ length: 14 }).map((_, index) => (
          <span
            key={index}
            className="absolute h-2 w-5 rounded-full"
            style={{
              left: `${12 + ((index * 17) % 70)}%`,
              top: `${18 + ((index * 23) % 55)}%`,
              background: garnish[index % garnish.length],
              transform: `rotate(${index * 21}deg)`,
            }}
          />
        ))}
      </div>
      <div className="absolute inset-x-8 bottom-4 rounded-2xl px-3 py-2 text-center" style={{ background: palette.shell }}>
        <p className="text-[9px] font-black uppercase tracking-wider" style={{ color: palette.accent }}>
          Peaceful Taste
        </p>
      </div>
    </div>
  );
}

function CakeVisual({ palette, garnish, compact }: { palette: ReturnType<typeof getProductVisualMeta>['palette']; garnish: string[]; compact: boolean }) {
  return (
    <div className={cn('relative z-10 shadow-2xl', compact ? 'h-20 w-24' : 'h-48 w-60')}>
      <div className="absolute inset-x-6 bottom-6 h-28 rounded-3xl" style={{ background: palette.shell }} />
      <div className="absolute inset-x-4 bottom-28 h-10 rounded-full" style={{ background: palette.shellSoft }} />
      {garnish.map((color, index) => (
        <span key={color} className="absolute top-5 h-4 w-4 rounded-full" style={{ left: `${36 + index * 14}%`, background: color }} />
      ))}
      <div className="absolute inset-x-12 bottom-10 rounded-2xl px-2 py-2 text-center" style={{ background: palette.accent }}>
        <p className="text-[8px] font-black uppercase text-white">Peaceful Taste</p>
      </div>
    </div>
  );
}

function PastryVisual({ palette, garnish, compact }: { palette: ReturnType<typeof getProductVisualMeta>['palette']; garnish: string[]; compact: boolean }) {
  return (
    <div className={cn('relative z-10 grid grid-cols-2 gap-3 rounded-[2rem] border border-white/20 bg-white/10 p-5 shadow-2xl backdrop-blur-sm', compact ? 'h-20 w-24' : 'h-48 w-56')}>
      {Array.from({ length: 4 }).map((_, index) => (
        <span
          key={index}
          className="rounded-full border border-white/25 shadow-lg"
          style={{ background: `radial-gradient(circle at 35% 35%, ${garnish[index % garnish.length]}, ${palette.accentSoft})` }}
        />
      ))}
    </div>
  );
}

function getOptimizedImageSource(
  imageUrl: string,
  variant: ProductVisualProps['variant']
) {
  if (!imageUrl.includes('/image/upload/')) {
    return {
      src: imageUrl,
      srcSet: undefined,
      width: variant === 'compact' ? 160 : variant === 'hero' ? 960 : 640,
      height: variant === 'compact' ? 160 : variant === 'hero' ? 960 : 640,
    };
  }

  const widthsByVariant = {
    hero: [480, 720, 960],
    card: [320, 480, 640],
    compact: [96, 128, 160],
  } satisfies Record<NonNullable<ProductVisualProps['variant']>, number[]>;
  const widths = widthsByVariant[variant ?? 'card'];
  const largestWidth = widths[widths.length - 1];
  const buildUrl = (width: number) =>
    imageUrl.replace(
      /\/image\/upload\/(?:[^/]+\/)*?(v\d+\/)/,
      `/image/upload/c_fill,g_auto,w_${width},h_${width}/f_auto/q_auto/$1`
    );

  return {
    src: buildUrl(largestWidth),
    srcSet: widths.map((width) => `${buildUrl(width)} ${width}w`).join(', '),
    width: largestWidth,
    height: largestWidth,
  };
}
