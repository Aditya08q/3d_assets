// Generated from the original single-file markup; edit freely.
export default function Nav() {
  return (
    <nav id="nav">
      {' '}
      <a className="logo" href="#top">
        <i></i>
        {'Mark'}
      </a>{' '}
      <div className="links">
        <a href="#ai">{'AI Agents'}</a>
        <a href="#drones">{'Drone Shows'}</a>
        <a href="#billboards">{'Billboards'}</a>
        <a href="#print">{'3D Printing'}</a>
        <a href="/shop">{'Shop'}</a>
        <a href="#process">{'Process'}</a>
      </div>{' '}
      <div className="tools">
        <button type="button" className="snd" id="snd" title="Sound" aria-pressed="false" aria-label="Sound">
          <i></i>
          <i></i>
          <i></i>
          <i></i>
          <span id="sndt">{'Sound off'}</span>
        </button>{' '}
        <button
          type="button"
          className="dn lang"
          id="lang"
          aria-pressed="false"
          aria-label={'हिन्दी में देखें'}
          lang="hi"
        >
          {'हि'}
        </button>{' '}
        <button type="button" className="dn" id="dn" aria-pressed="false" aria-label="Switch to dusk lighting">
          <i></i>
        </button>
      </div>{' '}
      <a className="btn p mag" href="#contact">
        {'Talk to us'}
      </a>{' '}
      <button type="button" className="mbtn" id="mbtn" aria-expanded="false" aria-controls="menu">
        <span>{'Menu'}</span>
        <i></i>
      </button>{' '}
    </nav>
  );
}
