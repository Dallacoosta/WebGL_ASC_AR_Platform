// Issues short-lived upload tokens so the admin page can send files straight to Vercel Blob.
// Only someone who knows ADMIN_PASSWORD can get a token, and only for paths under projects/<id>/.
import { handleUpload } from '@vercel/blob/client';
import { authError } from './_lib.js';

const PATH_RE = /^projects\/[a-z0-9]{4,16}\/[A-Za-z0-9._-]+$/;

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST only' });
    return;
  }
  try {
    const result = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async (pathname, clientPayload) => {
        let password = '';
        try { password = JSON.parse(clientPayload || '{}').password || ''; } catch { /* ignore */ }
        const problem = authError(password);
        if (problem) throw new Error(problem);
        if (!PATH_RE.test(pathname)) throw new Error('Upload path not allowed: ' + pathname);
        return {
          maximumSizeInBytes: 2 * 1024 * 1024 * 1024, // 2 GB per file
          addRandomSuffix: false,
          allowOverwrite: true,
        };
      },
    });
    res.status(200).json(result);
  } catch (err) {
    res.status(400).json({ error: err.message || String(err) });
  }
}
