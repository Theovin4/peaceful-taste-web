const routeLoaders: Record<string, () => Promise<unknown>> = {
  "/shop": () => import("@/pages/Shop"),
  "/services": () => import("@/pages/Services"),
  "/about": () => import("@/pages/About"),
  "/contact": () => import("@/pages/Contact"),
  "/cart": () => import("@/pages/Cart"),
  "/checkout": () => import("@/pages/PaymentCheckout"),
  "/social": () => import("@/pages/SocialShowcase"),
  "/blog": () => import("@/pages/Blog"),
  "/privacy-policy": () => import("@/pages/PrivacyPolicy"),
  "/terms-of-service": () => import("@/pages/TermsOfService"),
  "/refund-policy": () => import("@/pages/TrustPolicyPage"),
  "/delivery-policy": () => import("@/pages/TrustPolicyPage"),
  "/faq": () => import("@/pages/TrustPolicyPage"),
  "/catering": () => import("@/pages/BusinessLandingPage"),
  "/corporate-meals": () => import("@/pages/BusinessLandingPage"),
};

const prefetchedRoutes = new Set<string>();

function getRouteLoader(path: string) {
  if (path.startsWith("/products/")) {
    return () => import("@/pages/ProductLandingPage");
  }

  if (
    [
      "/cakes",
      "/drinks",
      "/pastries",
      "/parfait",
      "/yoghurt",
      "/soups",
      "/rice-meals",
      "/spaghetti",
      "/pepper-soup",
      "/snacks",
    ].includes(path)
  ) {
    return () => import("@/pages/CategoryLandingPage");
  }

  if (path.startsWith("/blog/")) {
    return () => import("@/pages/BlogArticle");
  }

  return routeLoaders[path];
}

export function prefetchRoute(path: string) {
  if (prefetchedRoutes.has(path)) return;

  const connection = (
    navigator as Navigator & {
      connection?: { saveData?: boolean; effectiveType?: string };
    }
  ).connection;

  if (connection?.saveData || connection?.effectiveType?.includes("2g")) {
    return;
  }

  const loader = getRouteLoader(path);
  if (!loader) return;

  prefetchedRoutes.add(path);
  void loader().catch(() => prefetchedRoutes.delete(path));
}
