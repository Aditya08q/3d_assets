// Reviews. Only someone with a delivered order can write one, once per product,
// from their own order page. Nothing shows until the owner approves it, and test
// reviews only ever show in test mode.
import { sql } from '@/lib/server/db';
import { hasDatabase, testMode } from '@/lib/server/mode';

export type Review = { id: string; stars: number; name: string; body: string; test: boolean; created_at: Date };
export type ReviewState = 'waiting' | 'shown' | 'hidden';
export type Score = { count: number; stars: number };

export async function reviewsOf(product: string): Promise<{ list: Review[]; score: Score }> {
  if (!hasDatabase()) return { list: [], score: { count: 0, stars: 0 } };
  const where = "product = $1 and state = 'shown' and test = $2";
  const [list, [score]] = await Promise.all([
    sql<Review>(`select id, stars, name, body, test, created_at from mark.reviews where ${where} order by created_at desc limit 12`, [product, testMode()]),
    sql<Score>(`select count(*)::int as count, coalesce(avg(stars), 0)::float8 as stars from mark.reviews where ${where}`, [product, testMode()]),
  ]);
  return { list, score };
}
/** Products of an order that already have this customer's review. */
export async function reviewed(order: string): Promise<string[]> {
  return (await sql<{ product: string }>('select product from mark.reviews where order_id = $1', [order])).map((r) => r.product);
}
export async function addReview(token: string, r: { product: string; stars: number; name: string; body: string }): Promise<boolean> {
  const rows = await sql(
    `insert into mark.reviews (order_id, product, test, stars, name, body)
     select id, $2, test, $3, $4, $5 from mark.orders
     where token = $1 and kind = 'order' and status = 'done' and exists (select 1 from jsonb_array_elements(lines) l where l->>'id' = $2)
     on conflict do nothing returning id`,
    [token, r.product, r.stars, r.name, r.body],
  );
  return rows.length > 0;
}

export type AdminReview = Review & { product: string; state: ReviewState; ref: string | null };
export const allReviews = (): Promise<AdminReview[]> =>
  sql(
    `select r.id, r.stars, r.name, r.body, r.test, r.created_at, r.product, r.state, o.ref from mark.reviews r left join mark.orders o on o.id = r.order_id
     order by (r.state = 'waiting') desc, r.created_at desc limit 300`,
  );
export async function setReview(id: string, state: ReviewState): Promise<boolean> {
  return (await sql('update mark.reviews set state = $2 where id = $1 returning id', [id, state])).length > 0;
}
export async function removeReview(id: string): Promise<boolean> {
  return (await sql('delete from mark.reviews where id = $1 returning id', [id])).length > 0;
}
