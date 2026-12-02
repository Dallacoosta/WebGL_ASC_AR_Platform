// Admin only (send the password in the "x-admin-password" header).
//   GET    /api/projects         → list all projects
//   DELETE /api/projects?id=abc  → delete a project and all its files
import { del } from '@vercel/blob';
import { ID_RE, authError, listAll } from './_lib.js';

export default async function handler(req, res) {
  const problem = authError(req.headers['x-admin-password']);
  if (problem) {
    res.status(401).json({ error: problem });
    return;
  }
  try {
    if (req.method === 'GET') {
      const blobs = await listAll('projects/');
      const manifests = blobs.filter((b) => /^projects\/[a-z0-9]{4,16}\/project\.json$/.test(b.pathname));
      const items = await Promise.all(
        manifests.map(async (b) => {
          try {
            const m = await (await fetch(b.url)).json();
            return {
              id: m.id,
              name: m.name || m.id,
              createdAt: m.createdAt || b.uploadedAt,
              steps: Array.isArray(m.steps) ? m.steps.length : 0,
            };
          } catch {
            return null;
          }
        })
      );
      const projects = items.filter(Boolean).sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
      res.status(200).json({ projects });
      return;
    }

    if (req.method === 'DELETE') {
      const id = String(req.query?.id || '');
      if (!ID_RE.test(id)) {
        res.status(400).json({ error: 'Bad project id' });
        return;
      }
      const blobs = await listAll(`projects/${id}/`);
      if (blobs.length) await del(blobs.map((b) => b.url));
      res.status(200).json({ deleted: blobs.length });
      return;
    }

    res.status(405).json({ error: 'GET or DELETE only' });
  } catch (err) {
    res.status(500).json({ error: err.message || String(err) });
  }
}
