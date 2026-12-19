# Richmond frontend

- This is a React and TypeScript SPA built with Vite. Routes are declared in `src/router.tsx`.
- The Go backend lives in `../richmond-api/`; change it if needed. Regenerate the OpenAPI client in `src/client/` using `README.md` rather than editing it by hand.
- Run `uvx prek run --all-files` for formatting, linting, and TypeScript checks. Rerun it if a hook modifies files.
- Run `go-task test` (`task test` if the binary is named `task`) for the frontend's Node.js tests. Tests are colocated as `*.test.ts`.
