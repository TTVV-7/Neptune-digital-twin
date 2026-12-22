// A vite server for scripts/preview/models.html (node scripts/preview/shoot.mjs): the repository as
// its root, World Drive's public folder for /rides, /cars and /garages.
import { join } from 'node:path';
const ROOT = join( import.meta.dirname, '..', '..' );
export default { root: ROOT, publicDir: join( ROOT, 'drive', 'public' ), server: { port: Number( process.env.PORT ?? 5199 ), strictPort: true }, logLevel: 'warn' };
