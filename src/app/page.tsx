import { LandingNav } from "@/components/landing/nav";
import { Hero } from "@/components/landing/hero";
import {
  AiBand,
  CallToAction,
  Features,
  FontsSection,
  Quotes,
  SiteFooter,
} from "@/components/landing/sections";

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-x-hidden">
      <LandingNav />
      <Hero />
      <Features />
      <AiBand />
      <FontsSection />
      <Quotes />
      <CallToAction />
      <SiteFooter />
    </main>
  );
}
