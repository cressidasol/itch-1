import { Tour } from "@/components/landing/Tour";
import { Bento, Faq, FinalCta, Footer, Hero, HowItWorks, Marquee, Nav, Playbook, Pricing } from "@/components/landing/Sections";

export default function Home() {
  return (
    <>
      <Nav />
      <main className="flex-1">
        <Hero />
        <Marquee />
        <HowItWorks />
        <Tour />
        <Bento />
        <Playbook />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
