import assert from 'node:assert/strict';
import test from 'node:test';
import { createServer } from 'vite';

async function loadConfig(api = '', storage = ''): Promise<typeof import('./config')> {
    const server = await createServer({
        configFile: false,
        envDir: false,
        optimizeDeps: { noDiscovery: true },
        server: { middlewareMode: true, watch: null, ws: false },
        define: {
            'import.meta.env.VITE_API_URL': JSON.stringify(api),
            'import.meta.env.VITE_BASE_S3_URL': JSON.stringify(storage),
        },
    });
    try {
        return (await server.ssrLoadModule('/src/config.ts')) as typeof import('./config');
    } finally {
        await server.close();
    }
}

const config = await loadConfig();

test('targets the cloud API and storage without local environment files', () => {
    assert.equal(config.API_URL, 'https://richmond-api.akorz.duckdns.org');
    assert.equal(
        config.getS3Path('http://rustfs:9000/main/cat.jpg'),
        'https://richmond-s3-api.akorz.duckdns.org/main/cat.jpg',
    );
});

test('respects Vite overrides for local development', async () => {
    const local = await loadConfig('http://localhost:8080', 'http://localhost:9900');
    assert.equal(local.API_URL, 'http://localhost:8080');
    assert.equal(local.getS3Path('http://rustfs:9000/main/cat.jpg'), 'http://localhost:9900/main/cat.jpg');
});

test('downloads retained photos through the public API without a frontend proxy', async (t) => {
    const urls: string[] = [];
    t.mock.method(globalThis, 'fetch', async (url: string) => {
        urls.push(url);
        return new Response('image');
    });
    await config.getOriginalPhoto('', 'post/5/cat photo.jpg');
    await config.getOriginalPhoto(
        config.getS3Path('http://rustfs:9000/main/post/5/cat%20photo.jpg?token=123'),
    );
    const expected = `${config.API_URL}/api/v1/file/post%2F5%2Fcat%20photo.jpg?quality=original`;
    assert.deepEqual(urls, [expected, expected]);
    assert.throws(() => config.getOriginalPhoto('https://example.com/main/file.jpg'));
});

test('uses the original GIF for every display size', () => {
    const image = {
        type: 'image/gif',
        originalUrl: 'https://example.com/animated',
        previewUrl: 'https://example.com/preview.jpg',
        thumbnailUrl: 'https://example.com/thumb.jpg',
    };
    for (const quality of ['original', 'preview', 'thumbnail'] as const) {
        assert.equal(config.getImagePath(image, quality), image.originalUrl);
    }
    assert.equal(
        config.getImagePath(
            {
                originalUrl: 'https://example.com/cat.GIF?token=1',
                thumbnailUrl: 'https://example.com/thumb.jpg',
            },
            'thumbnail',
        ),
        'https://example.com/cat.GIF?token=1',
    );
});

test('keeps thumbnails for ordinary photos and falls back if a GIF original is missing', () => {
    assert.equal(
        config.getImagePath(
            { type: 'image/jpeg', originalUrl: '/cat.jpg', thumbnailUrl: '/thumb.jpg' },
            'thumbnail',
        ),
        '/thumb.jpg',
    );
    assert.equal(
        config.getImagePath({ type: 'image/gif', thumbnailUrl: '/thumb.jpg' }, 'thumbnail'),
        '/thumb.jpg',
    );
});
