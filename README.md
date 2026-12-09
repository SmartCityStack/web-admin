# Smart City Admin

Vue administration panel for the Smart City API.

## Local development

Start the Laravel API, then run `npm ci` and `npm run dev`. The development
server uses the API at `http://localhost:8080/api`. To use another address, copy
`.env.example` to `.env.development.local` and set `VITE_API_BASE_URL` there.
Sign in with an account on the configured API.

## Static build for Laravel

Run `npm ci` and `npm run build`. Copy the contents of `dist/` into
`Backend/public/admin/` in the Laravel project. For a container deployment,
stage the files before building the Laravel image. Laravel serves the app
at `/admin/` and the browser calls `/api/v1` on the same origin. The static
build does not use a separate admin container or deployment service.

## Publication

Older commits in the original repository tracked private deployment files.
Use a fresh history for a public mirror, or remove those files from all
references intended for publication. Revoke and replace any credentials
previously committed before publishing.
