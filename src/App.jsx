import { Hero } from "./components/Hero.jsx";
import { LibraryTable } from "./components/LibraryTable.jsx";
import { MicroInteractions } from "./components/MicroInteractions.jsx";
import { Marquee } from "./components/Marquee.jsx";
import { BentoGrid } from "./components/BentoGrid.jsx";
import { ScrollDriven } from "./components/ScrollDriven.jsx";
import { GlobeVariants } from "./components/GlobeVariants.jsx";
import { InspirationGrid } from "./components/InspirationGrid.jsx";
import { PatternsAndPitfalls } from "./components/PatternsAndPitfalls.jsx";
import { Footer } from "./components/Footer.jsx";

export default function App() {
  return (
    <>
      <Hero />
      <Marquee />
      <LibraryTable />
      <MicroInteractions />
      <BentoGrid />
      <ScrollDriven />
      <GlobeVariants />
      <InspirationGrid />
      <PatternsAndPitfalls />
      <Footer />
    </>
  );
}
