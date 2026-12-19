import Hero from "@/components/Hero";
import Work from "@/components/Work";
import Experience from "@/components/Experience";
import About from "@/components/About";
import Education from "@/components/Education";
import Achievements from "@/components/Achievements";
import Contact from "@/components/Contact";
import BlockWorld from "@/components/BlockWorld";

export default function Home() {
  return (
    <>
      <div data-normal-only>
        <main>
          <Hero />
          <Work />
          <Experience />
          <About />
          <Education />
          <Achievements />
        </main>
        <Contact />
      </div>
      {/* Minecraft mode (PLAN-002 / CHANGE-01, CHANGE-02) */}
      <BlockWorld />
    </>
  );
}
