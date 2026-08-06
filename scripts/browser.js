import { chromium } from 'playwright';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const userDataDir = path.resolve(__dirname, '..', 'chrome-profile');

// Playwright desativa extensões por padrão (--disable-extensions e
// --disable-component-extensions-with-background-pages). Como o objetivo é usar o Chrome
// "normal" com o perfil persistente, essas flags são removidas para permitir instalar/usar
// extensões da Chrome Web Store nesse perfil.
export async function launchPersistentChrome(options = {}) {
  return chromium.launchPersistentContext(userDataDir, {
    channel: 'chrome',
    headless: false,
    viewport: null,
    ignoreDefaultArgs: [
      '--disable-extensions',
      '--disable-component-extensions-with-background-pages',
    ],
    ...options,
  });
}
