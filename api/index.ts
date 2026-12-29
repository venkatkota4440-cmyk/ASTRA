import type { Request, Response } from 'express';
import app from '../server.ts';

export default function handler(req: Request, res: Response) {
  const requestUrl = new URL(req.url || '/', 'http://localhost');
  const apiPath = requestUrl.searchParams.get('path');
  if (!apiPath) {
    res.status(400).json({ error: 'Missing API path.' });
    return;
  }

  requestUrl.searchParams.delete('path');
  req.url = `/api/${apiPath}${requestUrl.search}`;
  app(req, res);
}
