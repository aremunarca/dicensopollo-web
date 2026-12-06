process.argv.push('start');

import('./scripts/next.mjs').catch((error) => {
  console.error('No se pudo iniciar Next.js:', error);
  process.exitCode = 1;
});
