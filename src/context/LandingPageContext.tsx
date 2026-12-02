import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
} from "react";
import type {
  HeroContent,
  BenefitFeature,
  Testimonial,
  FAQ,
  PricingPlan,
} from "../utils/supabaseTypes";

interface LandingPageContextType {
  hero: HeroContent | null;
  benefitsFeatures: BenefitFeature[];
  testimonials: Testimonial[];
  faqs: FAQ[];
  pricingPlans: PricingPlan[];
  isLoading: boolean;
  error: string | null;
  refetchContent: () => Promise<void>;
}

const defaultContext: LandingPageContextType = {
  hero: null,
  benefitsFeatures: [],
  testimonials: [],
  faqs: [],
  pricingPlans: [],
  isLoading: true,
  error: null,
  refetchContent: async () => {},
};

const LandingPageContext =
  createContext<LandingPageContextType>(defaultContext);

export const useLandingPageContent = () => useContext(LandingPageContext);

interface LandingPageProviderProps {
  children: ReactNode;
}

const LandingPageProvider: React.FC<LandingPageProviderProps> = ({
  children,
}) => {
  const [content, setContent] = useState<
    Omit<LandingPageContextType, "isLoading" | "error" | "refetchContent">
  >({
    hero: null,
    benefitsFeatures: [],
    testimonials: [],
    faqs: [],
    pricingPlans: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchContent = async () => {
    try {
      setIsLoading(true);
      setError(null);

      // Dynamically import to break circular dependency
      const { getAllLandingPageContent } = await import("../utils/supabaseClient");
      const data = await getAllLandingPageContent();

      setContent({
        hero: data.hero,
        benefitsFeatures: data.benefits || [],
        testimonials: data.testimonials || [],
        faqs: data.faqs || [],
        pricingPlans: data.pricing || [],
      });
    } catch (err) {
      console.error("Error fetching landing page content:", err);
      setError("Failed to load content. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // The "/" page renders from static content, so its Supabase fetch is kept
    // off the critical path: it waits for an idle moment. Every other route
    // (pricing, FAQ, ...) still fetches immediately.
    if (typeof window !== "undefined" && window.location.pathname === "/") {
      const idle = (window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      });
      if (idle.requestIdleCallback) {
        const id = idle.requestIdleCallback(() => void fetchContent(), { timeout: 5000 });
        return () => idle.cancelIdleCallback?.(id);
      }
      const t = window.setTimeout(() => void fetchContent(), 2500);
      return () => window.clearTimeout(t);
    }
    void fetchContent();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = {
    ...content,
    isLoading,
    error,
    refetchContent: fetchContent,
  };

  return (
    <LandingPageContext.Provider value={value}>
      {children}
    </LandingPageContext.Provider>
  );
};
export { LandingPageProvider };
