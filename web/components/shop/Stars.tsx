/** Stars as a picture with words for screen readers. */
export default function Stars({ value, label }: { value: number; label?: string }) {
  return (
    <span className="stars" role="img" aria-label={label ?? `${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <i key={n} className={n <= Math.round(value) ? 'on' : ''} aria-hidden="true">
          ★
        </i>
      ))}
    </span>
  );
}
