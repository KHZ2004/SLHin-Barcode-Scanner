import { mkdir, writeFile } from 'node:fs/promises';
import process from 'node:process';
import { URL } from 'node:url';
import { createServer } from 'vite';

const server = await createServer({
  mode: 'development',
  server: { middlewareMode: true },
  optimizeDeps: { noDiscovery: true, entries: [] },
});
try {
  const { products, branches } = await server.ssrLoadModule('/src/mocks/catalog.ts');
  const directory = new URL('../backend/SlhSmartStock.Api/Fixtures/', import.meta.url);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL('inventory.json', directory), JSON.stringify({ branches, products }, null, 2) + '\n');
  process.stdout.write('Exported ' + products.length + ' fixture products.\n');
} finally {
  await server.close();
}
