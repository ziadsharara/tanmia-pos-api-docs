# Tanmia POS API docs

Use [Edit descriptions on GitHub](https://github.com/ziadsharara/tanmia-pos-api-docs/edit/main/openapi.yaml) to edit `openapi.yaml` in your browser. Sign in with an account that has write access. The site title and overview use `info.title` and `info.description`. Edit `pages/` for guides. Push or merge updates into `main` to publish the new version.

The root URL opens the introduction. Each OpenAPI tag generates a separate page in the left navigation, and Models has its own page. Add tags to operations in `openapi.yaml` to organize new features. `GET /health.json` checks GitHub Pages availability independently of the Spring backend and MySQL.

## Documenting business logic

For an endpoint with rules worth revisiting, add `description: |` under the operation in `openapi.yaml`. Use a Markdown heading such as `### Business logic`, then record the order of checks, calculation rules, exceptions, or effects on related records. See `POST /auth/login` for an example. Endpoints can omit the field entirely.

Operation descriptions are published on the public site. Keep private notes in a private location.

To build locally with Node.js 24:

```sh
npm ci
npm run build
```

To preview the standalone Scalar reference locally and make requests against a local backend:

```sh
npx -y @scalar/cli@latest document serve openapi.yaml --port 7971
```

The hosted site serves documentation. Use a terminal for the local API requests in the quickstart.
