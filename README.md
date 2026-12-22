# Richmond

React SPA with Vite, TanStack Router and Query, Tailwind CSS and shadcn/ui on Base UI. Caddy serves static files; only direct cat page requests need a small Node 24 handler.

## Development

Use Node.js 24, pnpm 10 and [Task](https://taskfile.dev/). Run `prek install` separately if you use [prek](https://prek.j178.dev/) for Git hooks.

```sh
task d
```

`task d` copies `.env.local.example` to `.env.local` only if it doesn't exist, installs dependencies from the frozen lockfile, then starts Vite (normally `http://localhost:5173`). The example points to a local backend and storage; it doesn't start those services. After editing `.env.local`, restart Vite. If the overrides are unset, the app uses `https://richmond-api.akorz.duckdns.org` and `https://richmond-s3-api.akorz.duckdns.org`. **Writes then affect the cloud backend.** Only use public values for `VITE_API_URL` and `VITE_BASE_S3_URL`; they are bundled into the client. Allow the frontend origin in the API's CORS settings.

Routes are declared in `src/router.tsx`. Keep non-home pages lazy and share query options between route loaders and components. Import shadcn components directly from `@/components/ui/<name>` to keep unused controls out of the initial bundle.

- `pnpm format` runs Oxfmt. `pnpm lint` runs Oxlint. `pnpm checkTs` runs tsgo.
- `uvx prek run --all-files` runs whitespace, final newline, LF, format, lint and type checks.
- `task test` (or `go-task test`, depending on the installed binary) runs the Node tests via `pnpm test`. `pnpm verify` checks formatting, types, lint, tests and the production build.

## Neurocats

`/neurocats` uses the mood queue in `../richmond-api` (migrations 010–011). Point `VITE_API_URL` at that API. Guests can try the preset previews; sign in and select a photo from your cats to enqueue a generation. Each account can have up to three queued or running jobs, even when the GPU worker is offline. See `../richmond-ai/README.md` to run the worker. No worker secrets or GPU dependencies belong in this repo.

## Workstation deployment and social previews

Use `https://richmond.akorz.duckdns.org/cats/17` for sharing. Richmond's Caddy serves the SPA and sends direct requests for `/cats/<id>` to the internal preview service. It fetches the public cat from the local Go API, adds escaped Open Graph and Twitter tags to Vite's HTML, and includes the result for TanStack Query. No crawler detection, JavaScript execution or per-cat build is required. Subsequent in-app navigation uses the SPA. Telegram may cache previously fetched previews.

1. The workstation needs the existing `richmond-api` Compose deployment (`richmond-api_default` network) and DNS for `richmond.akorz.duckdns.org` pointing at edge Caddy.
2. In the `main` GitHub environment, set `ANSIBLE_HOSTS` (inventory containing only `remote_workstation`) and `ANSIBLE_PASS` (vault password) as secrets. Set `ANSIBLE_KNOWN_HOSTS` as an environment variable with the workstation's trusted SSH host key. `.github/workflows/workstation.yml` verifies, builds and deploys on pushes to `main` or manual dispatch from `main`. It installs the files in `/srv/deploy/richmond-web` and starts Richmond's Caddy on `127.0.0.1:9904` in place of the preview-only listener.
3. Once the frontend is installed, deploy the updated `playbooks/workstation-caddy/deploy.yaml` from `../ansible-playbooks` **once** to proxy the whole site to that port. Future releases can change `deploy/Caddyfile` without reloading edge Caddy.

Check a current cat with `task d` or the public URL after deployment:

```sh
curl -fsS -A 'TelegramBot (like TwitterBot)' http://localhost:5173/cats/17 | grep 'property="og:'
curl -fsS -A 'TelegramBot (like TwitterBot)' https://richmond.akorz.duckdns.org/cats/17 | grep 'property="og:'
```

`pnpm preview` alone only serves static files. `pnpm build && node src/preview/server.ts` runs the production cat handler on port 8080, using the cloud API unless `CAT_API_ORIGIN` is set.

## API client generation

`src/client/` is generated. With a local API running, use the command below. Alternatively use `https://richmond-api.akorz.duckdns.org/swagger/doc.json` as the input spec.

```sh
pnpm dlx @openapitools/openapi-generator-cli@2.31.1 generate -i http://localhost:8080/swagger/doc.json -g typescript-fetch -o src/client --additional-properties=typescriptVersion=5.0.0
```
