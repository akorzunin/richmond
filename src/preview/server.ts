import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { InternalApiCatCatResponse } from '../client/models';
import { getCatImageMetadataUrl, getCatMetadata } from './catMetadata.ts';
import { CLOUD_API, CLOUD_STORAGE } from './endpoints.ts';

function escapeHtml(text: string) {
    return text
        .replaceAll('&', '&amp;')
        .replaceAll('<', '&lt;')
        .replaceAll('>', '&gt;')
        .replaceAll('"', '&quot;');
}

function renderPreview(html: string, cat: InternalApiCatCatResponse, canonical: string) {
    const photo = cat.titlePhoto;
    const fallback = (photo?.previewUrl || photo?.url || photo?.originalUrl || '').replace(
        'http://rustfs:9000',
        CLOUD_STORAGE,
    );
    const image = getCatImageMetadataUrl(
        CLOUD_API,
        photo?.key,
        fallback ? new URL(fallback, CLOUD_STORAGE).href : '',
    );
    const metadata = getCatMetadata(cat.name, image);
    const title = escapeHtml(metadata.title);
    const description = escapeHtml(metadata.description);
    const imageTags = image
        ? `
        <meta property="og:image" content="${escapeHtml(image)}" data-cat-preview />
        <meta property="og:image:alt" content="${title}" data-cat-preview />
        <meta name="twitter:image" content="${escapeHtml(image)}" data-cat-preview />`
        : '';
    const head = `
        <title data-cat-preview>${title}</title>
        <link rel="canonical" href="${canonical}" data-cat-preview />
        <meta name="description" content="${description}" data-cat-preview />
        <meta property="og:type" content="website" data-cat-preview />
        <meta property="og:url" content="${canonical}" data-cat-preview />
        <meta property="og:title" content="${title}" data-cat-preview />
        <meta property="og:description" content="${description}" data-cat-preview />
        <meta name="twitter:card" content="${metadata.twitter.card}" data-cat-preview />
        <meta name="twitter:title" content="${title}" data-cat-preview />
        <meta name="twitter:description" content="${description}" data-cat-preview />${imageTags}`;

    // Never allow user text to terminate the JSON script or act as a replacement pattern.
    const json = JSON.stringify(cat).replaceAll('<', '\\u003c');
    return html
        .replace('</head>', () => `${head}</head>`)
        .replace('</body>', () => `<script id="initial-cat" type="application/json">${json}</script></body>`);
}

export async function catDocument(html: string, url: string, api = CLOUD_API) {
    const match = /^\/cats\/(\d+)\/?(?:\?.*)?$/.exec(url);
    if (!match) return;
    // A direct cat URL must not advertise the homepage, even if its preview is unavailable.
    const shell = html.replace(/[ \t]*<meta\b[^>]*\sdata-home-preview\b[^>]*>\n?/g, '');
    const id = Number(match[1]);
    if (!Number.isSafeInteger(id)) return { status: 404, html: shell };

    try {
        const response = await fetch(`${api}/api/v1/cat/${id}`, { signal: AbortSignal.timeout(2500) });
        if (response.status === 404) return { status: 404, html: shell };
        if (!response.ok) throw new Error(`Cat API returned ${response.status}`);
        const cat: InternalApiCatCatResponse = await response.json();
        if (cat.catId !== id) throw new Error('Unexpected cat response');
        const canonical = `https://richmond.akorz.duckdns.org/cats/${id}`;
        return { status: 200, html: renderPreview(shell, cat, canonical) };
    } catch (error) {
        console.error(`Preview unavailable for cat ${id}`, error);
        // Browsers can still boot the SPA and retry; crawlers should not cache a blank preview.
        return { status: 503, html: shell };
    }
}

if (import.meta.main) {
    const html = readFileSync('dist/index.html', 'utf8');
    createServer(async (req, res) => {
        if (req.method !== 'GET' && req.method !== 'HEAD') {
            res.writeHead(405, { Allow: 'GET, HEAD' }).end();
            return;
        }
        const page = await catDocument(html, req.url ?? '', process.env.CAT_API_ORIGIN);
        res.writeHead(page?.status ?? 404, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store',
        });
        res.end(page?.html);
    }).listen(8080);
}
