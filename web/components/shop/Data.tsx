import { headers } from 'next/headers';

/** Facts for search engines. "<" is escaped, so no text in them can end the block. */
export default async function Data({ value }: { value: object | null }) {
  if (!value) return null;
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  return (
    <script type="application/ld+json" nonce={nonce}>
      {JSON.stringify(value).replaceAll('<', '\\u003c')}
    </script>
  );
}
