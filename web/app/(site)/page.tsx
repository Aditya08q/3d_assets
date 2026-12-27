import { connection } from 'next/server';
import TestBadge from '@/components/TestBadge';
import Visits from '@/components/Visits';
import { read } from '@/lib/shop/server/store';
import StudioRuntime from '@/components/StudioRuntime';
import Loader from '@/components/sections/Loader';
import SkipLink from '@/components/sections/SkipLink';
import Grain from '@/components/sections/Grain';
import Glow from '@/components/sections/Glow';
import FloatPreview from '@/components/sections/FloatPreview';
import SvgFilters from '@/components/sections/SvgFilters';
import Cursor from '@/components/sections/Cursor';
import CursorDot from '@/components/sections/CursorDot';
import Sparks from '@/components/sections/Sparks';
import Nav from '@/components/sections/Nav';
import Menu from '@/components/sections/Menu';
import CurtainBack from '@/components/sections/CurtainBack';
import CurtainFront from '@/components/sections/CurtainFront';
import Hero from '@/components/sections/Hero';
import Marquee from '@/components/sections/Marquee';
import About from '@/components/sections/About';
import Story from '@/components/sections/Story';
import Bento from '@/components/sections/Bento';
import Services from '@/components/sections/Services';
import AiAgents from '@/components/sections/AiAgents';
import DroneShows from '@/components/sections/DroneShows';
import Billboards from '@/components/sections/Billboards';
import Printing3D from '@/components/sections/Printing3D';
import QuoteBuilder from '@/components/sections/QuoteBuilder';
import Process from '@/components/sections/Process';
import Contact from '@/components/sections/Contact';
import Footer from '@/components/sections/Footer';

export default async function Home() {
  // Render per request so the proxy's CSP nonce reaches Next's own scripts.
  await connection();
  const { business } = (await read()).settings;
  return (
    <>
      <Loader />
      <SkipLink />
      <Grain />
      <Glow />
      <FloatPreview />
      <SvgFilters />
      <Cursor />
      <CursorDot />
      <Sparks />
      <Nav />
      <Menu />
      <CurtainBack />
      <CurtainFront />
      <Hero />
      <Marquee />
      <About />
      <Story />
      <Bento />
      <Services />
      <AiAgents />
      <DroneShows />
      <Billboards />
      <Printing3D />
      <QuoteBuilder />
      <Process />
      <Contact business={business} />
      <Footer />
      <TestBadge />
      <Visits />
      <StudioRuntime />
    </>
  );
}
