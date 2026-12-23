// Generated from the original single-file markup; edit freely.
import { SkylineContent } from '@/components/art/Scenes';
import { HERO } from '@/lib/content/hero';
import { Letters } from '@/components/Split';

export default function Hero() {
  return (
    <header className="hero vh" id="top" data-cur="Click">
      {' '}
      <canvas id="gl" aria-label="Animated swarm of light drones forming shapes"></canvas>{' '}
      <svg
        className="skyline"
        id="skyline"
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <SkylineContent />
      </svg>{' '}
      <div className="hud" id="hud">
        <b id="hudt">{'Mark studio'}</b>
        <span id="hudd">{'1,800 drones in formation'}</span>
        <div className="dots" id="hdots">
          {HERO.map((_, i) => (
            <i key={i}></i>
          ))}
        </div>
      </div>{' '}
      <div className="in">
        {' '}
        <h1 id="h1">
          <span className="ln">
            <span>
              <Letters text={'We build'} />
            </span>
          </span>
          <span className="ln">
            <span>
              <Letters text={'what gets'} />
            </span>
          </span>
          <span className="ln">
            <span>
              <Letters text={'noticed.'} />
            </span>
          </span>
        </h1>{' '}
        <div className="row">
          {' '}
          <p className="lead hfade">
            {
              'AI agents on your site, drones in your sky, billboards on your street and prototypes in your hands. One studio, four ways to stand out.'
            }
          </p>{' '}
          <div className="ctas hfade">
            {' '}
            <a className="btn p mag" href="#contact">
              {'Start a project '}
              <svg viewBox="0 0 16 16">
                <path d="M1 8h13M9 3l5 5-5 5" stroke="currentColor" strokeWidth="1.8" fill="none" />
              </svg>
            </a>{' '}
            <a className="btn mag" href="#services">
              {'Explore services'}
            </a>{' '}
          </div>{' '}
        </div>{' '}
      </div>{' '}
      <div className="scrollcue" aria-hidden="true"></div>{' '}
    </header>
  );
}
