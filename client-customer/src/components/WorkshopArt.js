// Small, local illustrations for entries without a dealer-supplied photo.
export default function Illustration({ art }) {
  const shapes = {
    wheel: <>
      <circle r="54" fill="#1a2739" /><circle r="43" stroke="#8e9eb5" />
      <circle r="36" fill="#fff" stroke="#fff" />
      {[0,72,144,216,288].map((v) => <path key={v} transform={'rotate(' + v + ')'} fill="#1a2739" d="M-11-30Q0-36 11-30L4-11H-4Z" />)}
      <circle r="8" fill="currentColor" />
    </>,
    tools: <>
      <path fill="#fff" d="M-16-26Q-20-57 10-56L-2-40L6-27L21-29L31-45Q44-15 16-7L-19 48Q-28 59-40 47Q-48 40-39 30L-10-13Z" />
      <circle cx="-29" cy="39" r="4" />
      <path fill="currentColor" d="M-50-39L-40-48L-22-35L-21-27L14 8L22 5L49 32Q56 40 49 48Q40 58 31 49L4 22L7 14L-28-20L-36-21Z" />
    </>,
    camera: <>
      <path d="M-14-24V-42H14V-24M-25-43H25" strokeWidth="7" />
      <rect x="-56" y="-26" width="112" height="68" rx="13" fill="#fff" />
      <circle cy="8" r="27" fill="#29394b" /><circle cy="8" r="17" fill="currentColor" />
      <circle cy="8" r="9" fill="#253347" /><circle cy="4" cx="4" r="4" fill="#fff" stroke="none" />
      <path stroke="currentColor" d="M-46-13H-34" strokeWidth="6" />
    </>,
    battery: <>
      <path d="M-41-30V-43H-24V-30M24-30V-43H41V-30" fill="#fff" />
      <rect x="-53" y="-31" width="106" height="70" rx="6" fill="#fff" />
      <rect x="-56" y="-32" width="112" height="14" rx="3" fill="#253347" />
      <path d="M4-14L-14 11H-2L-7 30L16 3H4L10-14Z" fill="currentColor" stroke="currentColor" />
      <path d="M-41 2H-27M-34-5V9M27 2H41" />
    </>,
    filter: <>
      <rect x="-57" y="-37" width="114" height="74" rx="6" fill="currentColor" />
      <rect x="-49" y="-29" width="98" height="58" rx="3" fill="#fff" />
      {Array.from({length:12},(_,i) => <path key={i} d="M0-27V27" transform={'translate('+(i*8-44)+' 0)'} stroke="#91a0af" />)}
    </>,
    mat: <>
      <path d="M-45-43H-9L10-24V50H-45Z" fill="#fff" />
      <path d="M11-50H46V40H-7V-30Z" fill="#253347" />
      {[0,1,2,3,4,5].map(i => <path key={i} transform={'translate(0 '+(i*10-23)+')'} d="M3 0H36M-35 0H-18" stroke="currentColor" />)}
    </>,
    audio: <>
      <rect x="-36" y="-54" width="72" height="108" rx="10" fill="#fff" />
      <circle cy="-31" r="11" fill="#253347" /><circle cy="16" r="27" fill="currentColor" />
      <circle cy="16" r="17" fill="#253347" /><circle cy="16" r="8" fill="#fff" />
      <path d="M45-22Q59 0 45 22M-45-22Q-59 0-45 22" />
    </>,
    wiper: <>
      <path d="M-60 24L-48-28Q0-44 48-28L60 24Q0 11-60 24Z" fill="#fff" />
      <path d="M-41 22L-8-10M9 20L41-11" strokeWidth="6" />
      <path d="M-43-3L0-17M8-4L44-16" stroke="currentColor" strokeWidth="6" />
    </>,
  };
  return (
    <div className="ws-art" aria-hidden="true">
      <svg viewBox="-100 -72 200 144" fill="none" stroke="#1b2b40" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <ellipse cx="0" cy="62" rx="53" ry="5" fill="#16283e" stroke="none" opacity=".1" />
        <g transform={art === 'wheel' ? undefined : 'rotate(-9)'}>{shapes[art] || shapes.tools}</g>
      </svg>
    </div>
  );
}
