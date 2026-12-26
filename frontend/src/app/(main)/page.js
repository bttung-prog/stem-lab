import BenefitsSection from "@/components/home/BenefitsSection";
import DiscoveriesSection from "@/components/home/DiscoveriesSection";
import FeaturesSection from "@/components/home/FeaturesSection";
import HeroSection from "@/components/home/HeroSection";
import ProblemSolutionSection from "@/components/home/ProblemSolutionSection";

export default function Home() {
  return (
    <main>
      <HeroSection />
      <ProblemSolutionSection />
      <BenefitsSection />
      <FeaturesSection />
      <DiscoveriesSection />
    </main>
  );
}
