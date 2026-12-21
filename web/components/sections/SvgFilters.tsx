// Generated from the original single-file markup; edit freely.
export default function SvgFilters() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <filter id="liq" x="-10%" y="-10%" width="120%" height="120%">
        <feTurbulence id="liqt" type="fractalNoise" baseFrequency=".012 .03" numOctaves="2" seed="3" />
        <feDisplacementMap id="liqd" in="SourceGraphic" scale="0" xChannelSelector="R" yChannelSelector="G" />
      </filter>
    </svg>
  );
}
