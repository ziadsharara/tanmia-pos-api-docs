# Tanmia POS API docs

Edit `openapi.yaml` for API changes and `pages/` for guides. Push or merge updates into `main` to publish the new version. The site build uses the routes in `scalar.config.json` and publishes the contents of `dist/` through GitHub Pages.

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
