import assert from 'node:assert/strict';
import test from 'node:test';
import { jsx } from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createMemoryHistory, RouterContextProvider } from '@tanstack/react-router';
import { createServer } from 'vite';
import type { InternalApiCatCatResponse } from '@/client';

test('daily feature shows available photos, details and a link to the featured cat', async (t) => {
    const server = await createServer({
        configFile: false,
        resolve: { tsconfigPaths: true },
        optimizeDeps: { noDiscovery: true },
        server: { middlewareMode: true, watch: null, ws: false },
    });
    t.after(() => server.close());
    const { default: Home } = (await server.ssrLoadModule('/src/app/page.tsx')) as typeof import('./page');
    const { router } = (await server.ssrLoadModule('/src/router.tsx')) as typeof import('../router');
    const { catQueryKeys } = (await server.ssrLoadModule(
        '/src/hooks/useCatData.ts',
    )) as typeof import('../hooks/useCatData');
    const client = new QueryClient();
    router.update({
        history: createMemoryHistory({ initialEntries: ['/'] }),
        context: { queryClient: client },
    });
    const render = (cat: InternalApiCatCatResponse | null) => {
        client.setQueryData(catQueryKeys.ofWeek, cat);
        return renderToStaticMarkup(
            jsx(QueryClientProvider, {
                client,
                children: jsx(RouterContextProvider, { router, children: jsx(Home, {}) }),
            }),
        );
    };
    const titlePhoto = { previewUrl: '/main.jpg' };
    const cat = { catId: 25, name: 'Фердинанд Великолепный', titlePhoto, habits: 'спать, играть, спать' };
    const single = render({ ...cat, galleryPhotos: [titlePhoto] });
    assert.match(single, /Фердинанд Великолепный/);
    assert.match(single, /href="\/cats\/25"/);
    assert.equal(single.match(/<li>спать<\/li>/g)?.length, 1);
    assert.doesNotMatch(single, /Следующая фотография|undefined кг|<dl/);
    const album = render({ ...cat, galleryPhotos: [{ previewUrl: '/other.jpg' }], weight: 4.5 });
    assert.match(album, /Следующая фотография/);
    assert.match(album, /4,5 кг/);
    assert.match(render(null), /href="\/cats"/);
});
