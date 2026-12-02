// Public: returns one project's manifest (target + model URLs) for the viewer.
//   GET /api/project?id=abc123
import { list } from '@vercel/blob';
import { ID_RE } from './_lib.js';

export default async function handler(req, res) {
  const id = String(req.query?.id || '');
  if (!ID_RE.test(id)) {
    res.status(400).json({ error: 'Bad project id' });
    return;
  }
  try {
    const { blobs } = await list({ prefix: `projects/${id}/project.json`, limit: 1 });
    if (!blobs.length) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    const r = await fetch(blobs[0].url);
    if (!r.ok) throw new Error('Could not read project file (' + r.status + ')');
    const manifest = await r.json();
    res.setHeader('Cache-Control', 'public, s-maxage=30, stale-while-revalidate=120');
    res.status(200).json(manifest);
  } catch (err) {
    res.status(500).json({ error: err.message || String(err) });
  }
}
