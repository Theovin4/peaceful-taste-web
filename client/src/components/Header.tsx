import { ShoppingCart, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useLocation } from 'wouter';
import { useCart } from '@/contexts/CartContext';
import { prefetchRoute } from '@/lib/routePrefetch';

const LOGO_URL = 'https://d2xsxph8kpxj0f.cloudfront.net/310519663417086272/fTUGaCUm9YQhQkvWWi8FLU/peaceful-taste-logo_09e2b0c8.jpg';

export default function Header() {
  const [location, setLocation] = useLocation();
  const { itemCount } = useCart();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'Home', href: '/' },
    { label: 'Shop', href: '/shop' },
    { label: 'Services', href: '/services' },
    { label: 'About', href: '/about' },
    { label: 'Blog', href: '/blog' },
    { label: 'Contact', href: '/contact' },
    { label: 'Social', href: '/social' },
  ];

  const handleNavClick = (href: string) => {
    setLocation(href);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-12 z-50 border-b border-accent/15 bg-[#101915]/95 backdrop-blur-xl sm:top-10">
      <div className="container flex h-16 items-center justify-between gap-3 md:h-[4.5rem]">
        <button
          onClick={() => handleNavClick('/')}
          className="group flex flex-none items-center gap-3 rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-label="Go to Peaceful Taste home page"
        >
          <img
            src={LOGO_URL}
            alt="Peaceful Taste"
            width={40}
            height={40}
            className="block h-10 w-10 flex-none rounded-lg border border-accent/30 object-cover"
            loading="eager"
            fetchPriority="low"
            decoding="async"
          />
          <span className="hidden text-sm font-semibold tracking-[0.08em] text-foreground group-hover:text-accent lg:block">PEACEFUL <span className="text-accent">TASTE</span></span>
        </button>

        <nav aria-label="Main navigation" className="hidden min-w-0 flex-1 items-center justify-center gap-1 md:flex lg:gap-2">
          {navItems.map((item) => (
            <button
              key={item.href}
              type="button"
              onClick={() => handleNavClick(item.href)}
              onPointerEnter={() => prefetchRoute(item.href)}
              onFocus={() => prefetchRoute(item.href)}
              onTouchStart={() => prefetchRoute(item.href)}
              aria-current={location === item.href ? 'page' : undefined}
              className={`whitespace-nowrap rounded-full px-3 py-2 text-[0.82rem] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${location === item.href ? 'bg-accent/15 text-accent' : 'text-foreground/75 hover:bg-white/5 hover:text-foreground'}`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="flex flex-none items-center gap-2">
          <button
            type="button"
            onClick={() => handleNavClick('/cart')}
            className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-accent/25 text-foreground transition-colors hover:bg-accent/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            aria-label="Shopping cart"
          >
            <ShoppingCart className="h-5 w-5 sm:h-6 sm:w-6" />
            {itemCount > 0 && (
              <span className="absolute -top-2 -right-2 bg-accent text-accent-foreground text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-accent/25 text-foreground transition-colors hover:bg-accent/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent md:hidden"
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav aria-label="Mobile navigation" className="border-t border-border bg-[#101915] md:hidden">
          <div className="container py-4 flex flex-col gap-2">
            {navItems.map((item) => (
              <button
                key={item.href}
                type="button"
                onClick={() => handleNavClick(item.href)}
                onFocus={() => prefetchRoute(item.href)}
                onTouchStart={() => prefetchRoute(item.href)}
                aria-current={location === item.href ? 'page' : undefined}
                className={`rounded-xl px-4 py-3 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${location === item.href ? 'bg-accent/15 text-accent' : 'text-foreground hover:bg-accent/10'}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
