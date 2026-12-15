import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { BlockList, isIPv4 } from 'node:net';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

function serviceWorker(): Plugin {
  return {
    name: 'stock-app-shell',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const worker = readFileSync(new URL('./src/pwa/service-worker.js', import.meta.url), 'utf8');
      const publicAssets = ['manifest.webmanifest', 'brand.svg', 'icon-192.png', 'icon-512.png'];
      const files = ['index.html', ...Object.keys(bundle), ...publicAssets];
      const paths = [...new Set(files)].sort().map(file => '/' + file);
      const hash = createHash('sha256').update(worker).update(paths.join('\n'));
      for (const asset of publicAssets) hash.update(readFileSync(new URL('./public/' + asset, import.meta.url)));
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: 'const SHELL_VERSION = ' + JSON.stringify(hash.digest('hex').slice(0, 16)) + ';\n' +
          'const SHELL_ASSETS = ' + JSON.stringify(paths) + ';\n' + worker,
      });
    },
  };
}

function phoneTestConfig(): { server: import('vite').ServerOptions; lanOnly: Plugin } | undefined {
  const host = process.env.SLH_PHONE_HOST;
  if (!host) return undefined;

  const [first, second] = host.split('.').map(Number);
  const privatePrefix = first === 10 ? 8 : first === 172 && second >= 16 && second <= 31 ? 12 :
    first === 192 && second === 168 ? 16 : undefined;
  if (!isIPv4(host) || privatePrefix === undefined) throw new Error('Phone testing requires a private LAN IPv4 address.');
  if (process.env.VITE_INVENTORY_MODE !== 'mock') throw new Error('Phone testing requires mock inventory mode.');

  const { SLH_PHONE_TLS_PFX: certificate, SLH_PHONE_TLS_PASSWORD: passphrase, SLH_PHONE_PREFIX: prefixValue } = process.env;
  if (!certificate || !passphrase) throw new Error('Start the phone test server with scripts/Start-MobileTest.ps1.');
  const prefix = Number(prefixValue);
  if (!Number.isInteger(prefix) || prefix < privatePrefix || prefix > 31) throw new Error('Invalid private LAN subnet.');

  const subnet = new BlockList();
  subnet.addSubnet(host, prefix);
  return {
    server: { host, strictPort: true, https: { pfx: readFileSync(certificate), passphrase } },
    lanOnly: {
      name: 'slh-mobile-test-lan',
      apply: 'serve',
      configureServer(server) {
        server.httpServer?.prependListener('connection', socket => {
          if (!socket.remoteAddress || !subnet.check(socket.remoteAddress)) socket.destroy();
        });
      },
    },
  };
}

export default defineConfig(({ command, isPreview }) => {
  const phone = command === 'serve' && !isPreview ? phoneTestConfig() : undefined;
  const plugins = [react(), tailwind(), serviceWorker()];
  if (phone) plugins.push(phone.lanOnly);
  return { plugins, server: phone?.server };
});
