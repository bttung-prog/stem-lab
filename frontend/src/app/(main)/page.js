import BenefitsSection from "@/components/BenefitsSection";
import DiscoveriesSection from "@/components/DiscoveriesSection";
import FeaturesSection from "@/components/FeaturesSection";
import HeroSection from "@/components/HeroSection";
import ProblemSolutionSection from "@/components/ProblemSolutionSection";
import ScrollToTopButton from "@/components/ScrollToTopButton";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <ProblemSolutionSection />
      <BenefitsSection />
      <FeaturesSection />
      <DiscoveriesSection />
      <ScrollToTopButton />
    </main>
  );
}
