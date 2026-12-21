// Generated from the original single-file markup; edit freely.
import { STORY } from '@/lib/content/services';

export default function Story() {
  return (
    <section className="story vh" id="story">
      {' '}
      <div className="sst">
        <div className="sin">
          {' '}
          <div className="eyebrow">{'One swarm, four services'}</div>{' '}
          <div className="ssteps" id="ssteps">
            {STORY.map(([h, p, id], i) => (
              <div key={id} className={`sstep${i ? '' : ' on'}`}>
                <h2>{h}</h2>
                <p>{p}</p>
                <a className="btn mag" href={`#${id}`}>
                  {`Explore ${h} `}
                  <svg viewBox="0 0 16 16">
                    <path d="M1 8h13M9 3l5 5-5 5" stroke="currentColor" strokeWidth="1.8" fill="none" />
                  </svg>
                </a>
              </div>
            ))}
          </div>{' '}
          <div className="sdots" id="sdots">
            <i></i>
            <i></i>
            <i></i>
            <i></i>
          </div>{' '}
        </div>
      </div>{' '}
    </section>
  );
}
