import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';

test('hides the footer on neurocats and keeps it on other pages', async (t) => {
    const server = await createServer({
        configFile: false,
        optimizeDeps: { noDiscovery: true },
        server: { middlewareMode: true, watch: null, ws: false },
    });
    t.after(() => server.close());
    const { default: Footer } = (await server.ssrLoadModule(
        '/src/components/Footer/index.tsx',
    )) as typeof import('./index');
    const render = (pathname: string) => renderToStaticMarkup(createElement(Footer, { pathname }));
    assert.equal(render('/neurocats'), '');
    assert.match(render('/cats'), /<footer/);
});
