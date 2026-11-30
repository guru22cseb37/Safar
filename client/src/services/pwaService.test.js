import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  isServiceWorkerSupported,
  isRunningStandalonePwa,
  registerServiceWorker,
} from './pwaService';

describe('pwaService and manifest', () => {
  it('handles unsupported service worker environments safely', async () => {
    expect(isServiceWorkerSupported()).toBe(false);
    expect(isRunningStandalonePwa()).toBe(false);
    const res = await registerServiceWorker();
    expect(res.registered).toBe(false);
  });

  it('includes a valid web app manifest, service worker, and PNG icons in public/', () => {
    const publicDir = path.resolve(process.cwd(), 'public');
    const manifestPath = path.join(publicDir, 'manifest.webmanifest');
    const swPath = path.join(publicDir, 'sw.js');
    const icon192 = path.join(publicDir, 'icons', 'icon-192.png');
    const icon512 = path.join(publicDir, 'icons', 'icon-512.png');

    expect(fs.existsSync(manifestPath)).toBe(true);
    expect(fs.existsSync(swPath)).toBe(true);
    expect(fs.existsSync(icon192)).toBe(true);
    expect(fs.existsSync(icon512)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    expect(manifest.short_name).toBe('Safar');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.some((i) => i.sizes === '192x192')).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === '512x512')).toBe(true);
  });
});
