import { cp, writeFile } from 'node:fs/promises';
import { build } from 'vite';

await build({ base: '/MATH7243/' });
// Keep the repository's existing course materials at their original URLs.
await cp('HTML', 'dist/HTML', { recursive: true });
await writeFile('dist/.nojekyll', '');
