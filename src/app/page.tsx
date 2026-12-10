import Header from "@/components/chrome/Header";
import Menu from "@/components/chrome/Menu";
import Hero from "@/components/sections/Hero";
import WhatIDo from "@/components/sections/WhatIDo";
import Impact from "@/components/sections/Impact";
import Experience from "@/components/sections/Experience";
import About from "@/components/sections/About";
import Contact from "@/components/sections/Contact";
import PageMotion from "@/motion/PageMotionIsland";
import GLIslands from "@/webgl/GLIslands";
import { jsonLd, structuredData } from "@/lib/seo";

/** Section order. Hero + What I do share one stack; Experience is held under About in the second. */
export default function Home() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(structuredData()) }} />
      <Header />
      <Menu />
      <main>
        <div className="vn-stack">
          <Hero />
          <WhatIDo />
        </div>
        <Impact />
        <div className="vn-stack">
          <Experience />
          <About />
        </div>
        <Contact />
      </main>
      <PageMotion />
      <GLIslands />
    </>
  );
}
