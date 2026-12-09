import { lazy, Suspense, useEffect, type ComponentType } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { CartProvider } from "./contexts/CartContext";
import Header from "./components/Header";
import Footer from "./components/Footer";
import WhatsAppButton from "./components/WhatsAppButton";
import AnnouncementBar from "./components/AnnouncementBar";
import { retryChunkImport } from "./lib/chunkRecovery";

import Home from "./pages/Home";

function lazyWithRecovery<T extends ComponentType<any>>(
  loader: () => Promise<{ default: T }>
) {
  return lazy(() => retryChunkImport(loader));
}

const Shop = lazyWithRecovery(() => import("./pages/Shop"));
const Services = lazyWithRecovery(() => import("./pages/Services"));
const About = lazyWithRecovery(() => import("./pages/About"));
const Contact = lazyWithRecovery(() => import("./pages/Contact"));
const Cart = lazyWithRecovery(() => import("./pages/Cart"));
const PaymentCheckout = lazyWithRecovery(() => import("./pages/PaymentCheckout"));
const PaymentSuccess = lazyWithRecovery(() => import("./pages/PaymentSuccess"));
const FlutterwavePaymentStatus = lazyWithRecovery(() => import("./pages/FlutterwavePaymentStatus"));
const SocialShowcase = lazyWithRecovery(() => import("./pages/SocialShowcase"));
const Blog = lazyWithRecovery(() => import("./pages/Blog"));
const BlogArticle = lazyWithRecovery(() => import("./pages/BlogArticle"));
const AdminDashboard = lazyWithRecovery(() => import("./pages/AdminDashboard"));
const PrivacyPolicy = lazyWithRecovery(() => import("./pages/PrivacyPolicy"));
const TermsOfService = lazyWithRecovery(() => import("./pages/TermsOfService"));
const CategoryLandingPage = lazyWithRecovery(() => import("./pages/CategoryLandingPage"));
const ProductLandingPage = lazyWithRecovery(() => import("./pages/ProductLandingPage"));
const TrustPolicyPage = lazyWithRecovery(() => import("./pages/TrustPolicyPage"));
const BusinessLandingPage = lazyWithRecovery(() => import("./pages/BusinessLandingPage"));
const NotFound = lazyWithRecovery(() => import("./pages/NotFound"));

function RouteLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6">
      <div className="glass-panel w-full max-w-lg rounded-3xl px-6 py-10 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-accent">
          Peaceful Taste
        </p>
        <h2 className="mt-3 text-heading text-foreground">Loading your page</h2>
        <p className="mt-3 text-muted-foreground">
          Bringing in the next page as quickly as possible.
        </p>
        <div className="mx-auto mt-6 h-2 w-40 overflow-hidden rounded-full bg-card">
          <div className="h-full w-1/2 animate-pulse rounded-full bg-accent" />
        </div>
      </div>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={Home} />
      <Route path={"/shop"} component={Shop} />
      <Route path={"/services"} component={Services} />
      <Route path={"/about"} component={About} />
      <Route path={"/contact"} component={Contact} />
      <Route path={"/cart"} component={Cart} />
      <Route path={"/checkout"} component={PaymentCheckout} />
      <Route path={"/payment-success"} component={PaymentSuccess} />
      <Route path={"/payment-status"} component={FlutterwavePaymentStatus} />
      <Route path={"/social"} component={SocialShowcase} />
      <Route path={"/blog"} component={Blog} />
      <Route path={"/blog/:slug"}>
        {(params) => <BlogArticle slug={params.slug} />}
      </Route>
      <Route path={"/admin"} component={AdminDashboard} />
      <Route path={"/privacy-policy"} component={PrivacyPolicy} />
      <Route path={"/terms-of-service"} component={TermsOfService} />
      <Route path={"/refund-policy"}>
        <TrustPolicyPage type="refund" />
      </Route>
      <Route path={"/delivery-policy"}>
        <TrustPolicyPage type="delivery" />
      </Route>
      <Route path={"/faq"}>
        <TrustPolicyPage type="faq" />
      </Route>
      <Route path={"/catering"}>
        <BusinessLandingPage type="catering" />
      </Route>
      <Route path={"/corporate-meals"}>
        <BusinessLandingPage type="corporate" />
      </Route>
      <Route path={"/cakes"}>
        <CategoryLandingPage slug="cakes" />
      </Route>
      <Route path={"/drinks"}>
        <CategoryLandingPage slug="drinks" />
      </Route>
      <Route path={"/pastries"}>
        <CategoryLandingPage slug="pastries" />
      </Route>
      <Route path={"/parfait"}>
        <CategoryLandingPage slug="parfait" />
      </Route>
      <Route path={"/yoghurt"}>
        <CategoryLandingPage slug="yoghurt" />
      </Route>
      <Route path={"/soups"}>
        <CategoryLandingPage slug="soups" />
      </Route>
      <Route path={"/rice-meals"}>
        <CategoryLandingPage slug="rice-meals" />
      </Route>
      <Route path={"/spaghetti"}>
        <CategoryLandingPage slug="spaghetti" />
      </Route>
      <Route path={"/pepper-soup"}>
        <CategoryLandingPage slug="pepper-soup" />
      </Route>
      <Route path={"/snacks"}>
        <CategoryLandingPage slug="snacks" />
      </Route>
      <Route path={"/products/cakes"}>
        <ProductLandingPage slug="cakes" />
      </Route>
      <Route path={"/products/fruit-parfait"}>
        <ProductLandingPage slug="fruit-parfait" />
      </Route>
      <Route path={"/products/yoghurt"}>
        <ProductLandingPage slug="yoghurt" />
      </Route>
      <Route path={"/products/tiger-nut-drink"}>
        <ProductLandingPage slug="tiger-nut-drink" />
      </Route>
      <Route path={"/products/zobo"}>
        <ProductLandingPage slug="zobo" />
      </Route>
      <Route path={"/products/pastries"}>
        <ProductLandingPage slug="pastries" />
      </Route>
      <Route path={"/products/puff-puff"}>
        <ProductLandingPage slug="puff-puff" />
      </Route>
      <Route path={"/products/soups"}>
        <ProductLandingPage slug="soups" />
      </Route>
      <Route path={"/products/rice-meals"}>
        <ProductLandingPage slug="rice-meals" />
      </Route>
      <Route path={"/products/spaghetti"}>
        <ProductLandingPage slug="spaghetti" />
      </Route>
      <Route path={"/products/pepper-soup"}>
        <ProductLandingPage slug="pepper-soup" />
      </Route>
      <Route path={"/products/snacks"}>
        <ProductLandingPage slug="snacks" />
      </Route>
      <Route path={"/products/drinks"}>
        <ProductLandingPage slug="drinks" />
      </Route>
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [location] = useLocation();
  const isAdminRoute = location.startsWith("/admin");

  useEffect(() => {
    if (typeof window === "undefined") return;
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location]);

  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <CartProvider>
          <TooltipProvider>
            <Toaster />
            {!isAdminRoute && <AnnouncementBar />}
            <div className={isAdminRoute ? "" : "pt-12 sm:pt-10"}>
              <Suspense fallback={<RouteLoader />}>
                {!isAdminRoute && <Header />}
                <Router />
                {!isAdminRoute && <Footer />}
                {!isAdminRoute && <WhatsAppButton />}
              </Suspense>
            </div>
          </TooltipProvider>
        </CartProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
