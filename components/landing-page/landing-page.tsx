import { AccessSection } from "@/components/landing-page/access-section";
import { CapabilitiesSection } from "@/components/landing-page/capabilities-section";
import { FaqSection } from "@/components/landing-page/faq-section";
import { FeaturesSection } from "@/components/landing-page/features-section";
import { Footer } from "@/components/landing-page/footer";
import { HeroSection } from "@/components/landing-page/hero-section";
import { Navbar } from "@/components/landing-page/navbar";
import { IntegrationSection } from "@/components/landing-page/integration-section";
import { WorkflowSection } from "@/components/landing-page/workflow-section";
import { ScrollAnimations } from "@/components/landing-page/scroll-animations";
import "@/components/landing-page/landing-page.css";

export function LandingPage() {
  return (
    <div
      id="top"
      className="urbane-landing min-h-screen overflow-x-clip bg-background text-foreground"
    >
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:rounded focus:bg-background focus:p-4"
      >
        Skip to content
      </a>
      <Navbar />
      <noscript>
        <style>{`
          .urbane-landing #main-content > section,
          .urbane-landing [data-scroll-card] { opacity: 1 !important; }
        `}</style>
      </noscript>
      <ScrollAnimations>
        <HeroSection />
        <FeaturesSection />
        <WorkflowSection />
        <CapabilitiesSection />
        <IntegrationSection />
        <FaqSection />
        <AccessSection />
      </ScrollAnimations>
      <Footer />
    </div>
  );
}
