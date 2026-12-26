// Uploads. ?kind=photo takes a WebP, JPEG or PNG; ?kind=model takes the mesh
// file the panel makes from an STL or OBJ in the browser.
import { meshFile } from '@/lib/shop/schema';
import { admin, body, bytes, json } from '@/lib/shop/server/api';
import { Invalid } from '@/lib/shop/server/errors';
import { pictureType, saveMedia } from '@/lib/shop/server/store';

const MB = 1024 * 1024;

export const POST = admin(async (req) => {
  const kind = new URL(req.url).searchParams.get('kind');
  if (kind === 'photo') {
    const data = await bytes(req, 4 * MB);
    const ext = pictureType(data);
    if (!ext) throw new Invalid('Photo', 'Use a JPG, PNG or WebP picture.');
    return json({ url: await saveMedia(data, ext) }, 201);
  }
  if (kind === 'model') {
    const mesh = meshFile(await body(req, 12 * MB));
    return json({ url: await saveMedia(Buffer.from(JSON.stringify(mesh)), 'json') }, 201);
  }
  throw new Invalid('Upload', 'Pick a photo or a 3D model.');
});
