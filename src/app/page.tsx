import Hero from "@/components/Hero";
import Work from "@/components/Work";
import Experience from "@/components/Experience";
import About from "@/components/About";
import Education from "@/components/Education";
import Achievements from "@/components/Achievements";
import Contact from "@/components/Contact";
import NormalOnly from "@/components/NormalOnly";
import Versions from "@/components/Versions";

export default function Home() {
  return (
    <>
      <NormalOnly>
        <main id="main" tabIndex={-1} className="outline-none">
          <Hero />
          <Work />
          <Achievements />
          <Experience />
          <About />
          <Education />
        </main>
        <Contact />
      </NormalOnly>
      {/* Minecraft and Windows 11 (PLAN-005) */}
      <Versions />
    </>
  );
}
