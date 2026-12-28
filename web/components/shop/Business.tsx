import type { Business } from '@/lib/shop/types';

/** Shown on the policy pages until the owner has filled in who runs the shop. */
export const unfinished = (b: Business): boolean => !b.name || !b.address || !(b.email || b.phone) || !b.officer;
export function Draft({ business }: { business: Business }) {
  return unfinished(business) ? <p className="draft">Draft: the shop’s own details are still missing from this page, and its owner has not confirmed these terms yet.</p> : null;
}

const missing = <em>Not added yet</em>;
export default function BusinessDetails({ business: b }: { business: Business }) {
  return (
    <dl>
      <div>
        <dt>Business</dt>
        <dd>{b.name || missing}</dd>
      </div>
      <div>
        <dt>Address</dt>
        <dd className="pre">{b.address || missing}</dd>
      </div>
      <div>
        <dt>Email</dt>
        <dd>{b.email ? <a href={`mailto:${encodeURIComponent(b.email)}`}>{b.email}</a> : missing}</dd>
      </div>
      <div>
        <dt>Phone</dt>
        <dd>{b.phone ? <a href={`tel:${b.phone.replace(/[^\d+]/g, '')}`}>{b.phone}</a> : missing}</dd>
      </div>
      <div>
        <dt>Complaints</dt>
        <dd>{b.officer || missing}</dd>
      </div>
    </dl>
  );
}
