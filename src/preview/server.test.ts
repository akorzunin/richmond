import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { catDocument } from './server.ts';

const shell = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');

test('the home preview is in the static HTML head', () => {
    const head = shell.split('</head>')[0];
    assert.match(head, /property="og:type" content="website"/);
    assert.match(head, /property="og:url" content="https:\/\/richmond\.akorz\.duckdns\.org\/"/);
    assert.match(head, /property="og:title" content="Пушистик дня"/);
    assert.match(head, /property="og:description"\s+content="[^"]+"/);
    assert.match(head, /property="og:image" content="https:\/\/richmond\.akorz\.duckdns\.org\/rich\.jpg"/);
    assert.match(head, /name="twitter:card" content="summary_large_image"/);
});

test('a direct cat URL returns the preview in the HTML head and one safe copy of the API data', async (t) => {
    const cat = {
        catId: 17,
        name: 'Кот "Мур" & $& <Мяу>',
        description: '</script><script>alert(1)</script>',
        titlePhoto: { key: 'cat/17/my cat.jpg' },
    };
    const request = t.mock.method(globalThis, 'fetch', async () => Response.json(cat));
    const page = await catDocument(shell, '/cats/17/?from=telegram', 'http://richmond-api:8080');
    assert.equal(page?.status, 200);
    assert.equal(request.mock.calls[0].arguments[0], 'http://richmond-api:8080/api/v1/cat/17');
    const head = page.html.split('</head>')[0];
    assert.doesNotMatch(head, /data-home-preview|rich\.jpg/);
    assert.equal(head.match(/property="og:title"/g)?.length, 1);
    assert.ok(head.includes('property="og:title" content="Кот &quot;Мур&quot; &amp; $&amp; &lt;Мяу&gt;"'));
    assert.ok(head.includes('property="og:url" content="https://richmond.akorz.duckdns.org/cats/17"'));
    assert.ok(head.includes('property="og:description"'));
    assert.ok(head.includes('name="twitter:card" content="summary_large_image"'));
    const image = 'https://richmond-api.akorz.duckdns.org/api/v1/file/cat/17/my%20cat.jpg?quality=preview';
    assert.ok(head.includes(`property="og:image" content="${image}"`));
    assert.ok(head.includes(`name="twitter:image" content="${image}"`));
    assert.ok(!page.html.includes('<script>alert'));
    const json = page.html.match(/<script id="initial-cat" type="application\/json">(.*?)<\/script>/)?.[1];
    assert.ok(json);
    assert.deepEqual(JSON.parse(json), cat);
});

test('uses the public storage preview that supports both HEAD and GET even when a key exists', async (t) => {
    t.mock.method(globalThis, 'fetch', async () =>
        Response.json({
            catId: 1,
            titlePhoto: { key: 'cat/1.jpg', previewUrl: 'http://rustfs:9000/main/cat/1-preview.jpg' },
        }),
    );
    const page = await catDocument(shell, '/cats/1');
    assert.ok(
        page?.html.includes(
            'property="og:image" content="https://richmond-s3-api.akorz.duckdns.org/main/cat/1-preview.jpg"',
        ),
    );
});

test('legacy images use public storage rather than the internal RustFS address', async (t) => {
    t.mock.method(globalThis, 'fetch', async () =>
        Response.json({
            catId: 1,
            titlePhoto: { url: 'http://rustfs:9000/main/cat/1.jpg' },
        }),
    );
    const page = await catDocument(shell, '/cats/1');
    assert.ok(
        page?.html.includes(
            'property="og:image" content="https://richmond-s3-api.akorz.duckdns.org/main/cat/1.jpg"',
        ),
    );
});

test('non-cat routes do not fetch; missing cats and API failures still serve the SPA shell', async (t) => {
    const request = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 404 }));
    for (const url of ['/', '/cats', '/cats/17x', '/cats/17/extra']) {
        assert.equal(await catDocument(shell, url), undefined);
    }
    assert.equal(request.mock.callCount(), 0);
    const missing = await catDocument(shell, '/cats/123');
    assert.equal(missing?.status, 404);
    assert.match(missing.html, /id="root"/);
    assert.doesNotMatch(missing.html, /property="og:|name="twitter:/);
    request.mock.mockImplementation(async () => new Response(null, { status: 500 }));
    t.mock.method(console, 'error', () => {});
    assert.deepEqual(await catDocument(shell, '/cats/123'), { status: 503, html: missing.html });
});
