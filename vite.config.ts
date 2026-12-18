import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { catDocument } from './src/preview/server.ts';

export default defineConfig({
    plugins: [
        react(),
        tailwindcss(),
        {
            name: 'cat-previews',
            apply: 'serve',
            async transformIndexHtml(html, context) {
                const api = context.server?.config.env.VITE_API_URL;
                const page = await catDocument(html, context.originalUrl ?? context.path, api || undefined);
                return page?.html ?? html;
            },
        },
    ],
    resolve: { tsconfigPaths: true },
});
