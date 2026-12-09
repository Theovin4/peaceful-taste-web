import { Mail, Phone, MapPin, Facebook, Instagram, MessageCircle } from 'lucide-react';
import { useLocation } from 'wouter';
import { prefetchRoute } from '@/lib/routePrefetch';
import { businessProfile } from '@/lib/seoContent';

function TikTokIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4 fill-current">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.35V2h-3.13v13.18a2.83 2.83 0 1 1-2-2.69V9.3a6 6 0 1 0 5.13 5.88V8.54a7.9 7.9 0 0 0 4.77 1.6V6.69Z" />
    </svg>
  );
}

export default function Footer() {
  const [, setLocation] = useLocation();
  const currentYear = new Date().getFullYear();
  const transitionStyle = { transition: 'all 300ms cubic-bezier(0.4, 0, 0.2, 1)' };

  return (
    <footer className="mt-20 border-t border-border bg-[#0b1014] text-foreground">
      <div className="container py-16">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.26em] text-accent">Peaceful Taste</p>
            <h3 className="mb-4 text-lg font-bold">Order fresh favorites customers come back for.</h3>
            <p className="mb-4 text-sm text-muted-foreground">
              Fresh meals, parfaits, pastries and drinks delivered from Lagos to Mowe. Ask us on WhatsApp about subscription packages and delivery to your address.
            </p>
            <div className="flex gap-3">
              <a href="https://facebook.com/peacefultaste" target="_blank" rel="noopener noreferrer" aria-label="Visit Peaceful Taste on Facebook" className="rounded-full border border-border p-2 text-muted-foreground hover:text-accent" style={transitionStyle}>
                <Facebook className="h-4 w-4" />
              </a>
              <a href="https://instagram.com/peacefultaste" target="_blank" rel="noopener noreferrer" aria-label="Visit Peaceful Taste on Instagram" className="rounded-full border border-border p-2 text-muted-foreground hover:text-accent" style={transitionStyle}>
                <Instagram className="h-4 w-4" />
              </a>
              <a href="https://tiktok.com/@peacefultaste_" target="_blank" rel="noopener noreferrer" aria-label="Visit Peaceful Taste on TikTok" className="rounded-full border border-border p-2 text-muted-foreground hover:text-accent" style={transitionStyle}>
                <TikTokIcon />
              </a>
              <a href="https://wa.me/2349022621323" target="_blank" rel="noopener noreferrer" aria-label="Order from Peaceful Taste on WhatsApp" className="rounded-full border border-border p-2 text-muted-foreground hover:text-accent" style={transitionStyle}>
                <MessageCircle className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h4 className="mb-4 font-semibold text-foreground">Quick Links</h4>
            <ul className="space-y-2 text-sm">
              {[
                ['Home', '/'],
                ['Shop', '/shop'],
                ['Services', '/services'],
                ['About', '/about'],
                ['Blog', '/blog'],
                ['FAQ', '/faq'],
                ['Cakes', '/products/cakes'],
                ['Fruit Parfait', '/products/fruit-parfait'],
                ['Yoghurt', '/products/yoghurt'],
                ['Zobo', '/products/zobo'],
                ['Tiger Nut Drink', '/products/tiger-nut-drink'],
                ['Pastries', '/products/pastries'],
                ['Puff Puff', '/products/puff-puff'],
                ['Soups', '/products/soups'],
                ['Rice Meals', '/products/rice-meals'],
                ['Spaghetti', '/products/spaghetti'],
                ['Pepper Soup', '/products/pepper-soup'],
                ['Snacks', '/products/snacks'],
                ['Drinks', '/products/drinks'],
              ].map(([label, href]) => (
                <li key={href}>
                  <button
                    type="button"
                    onClick={() => setLocation(href)}
                    onPointerEnter={() => prefetchRoute(href)}
                    onFocus={() => prefetchRoute(href)}
                    onTouchStart={() => prefetchRoute(href)}
                    className="text-muted-foreground hover:text-accent"
                    style={transitionStyle}
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-semibold text-foreground">Contact</h4>
            <ul className="space-y-3 text-sm">
              <li className="flex items-start gap-2 text-muted-foreground">
                <Phone className="mt-0.5 h-4 w-4 flex-shrink-0 text-accent" />
                <span>+234 902 262 1323</span>
              </li>
              <li className="flex items-start gap-2 text-muted-foreground">
                <Mail className="mt-0.5 h-4 w-4 flex-shrink-0 text-accent" />
                <span>queenofpeace323@gmail.com</span>
              </li>
              <li className="flex items-start gap-2 text-muted-foreground">
                <MapPin className="mt-0.5 h-4 w-4 flex-shrink-0 text-accent" />
                <span>{businessProfile.address}</span>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-semibold text-foreground">Hours</h4>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li><span className="font-medium text-foreground">Mon - Fri:</span> 8am - 8pm</li>
              <li><span className="font-medium text-foreground">Sat:</span> 9am - 9pm</li>
              <li><span className="font-medium text-foreground">Sun:</span> 10am - 6pm</li>
            </ul>
          </div>
        </div>

        <div className="mt-12 border-t border-border/60 pt-8">
          <div className="flex flex-col items-center justify-between gap-4 text-sm md:flex-row">
            <p className="text-muted-foreground">&copy; {currentYear} Peaceful Taste. All rights reserved.</p>
            <div className="flex flex-wrap justify-center gap-4 md:justify-end md:gap-6">
              <button type="button" onClick={() => setLocation('/privacy-policy')} className="text-muted-foreground hover:text-accent" style={transitionStyle}>Privacy Policy</button>
              <button type="button" onClick={() => setLocation('/terms-of-service')} className="text-muted-foreground hover:text-accent" style={transitionStyle}>Terms of Service</button>
              <button type="button" onClick={() => setLocation('/delivery-policy')} className="text-muted-foreground hover:text-accent" style={transitionStyle}>Delivery Policy</button>
              <button type="button" onClick={() => setLocation('/refund-policy')} className="text-muted-foreground hover:text-accent" style={transitionStyle}>Refund Policy</button>
            </div>
          </div>
          <p className="mt-4 text-center text-xs leading-6 text-muted-foreground md:text-left">
            By using this website, you agree to our terms and the use of essential cookies or browser storage needed for cart activity and secure checkout.
          </p>
        </div>
      </div>
    </footer>
  );
}
