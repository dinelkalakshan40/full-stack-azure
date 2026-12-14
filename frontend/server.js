import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const app = express();
const dir = path.dirname(fileURLToPath(import.meta.url));
app.use(express.static(path.join(dir, 'dist')));
app.get('*', (_req, res) => res.sendFile(path.join(dir, 'dist', 'index.html')));
app.listen(process.env.PORT || 8080, '0.0.0.0');
