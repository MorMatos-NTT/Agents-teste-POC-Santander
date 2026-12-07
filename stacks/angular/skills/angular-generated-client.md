---
name: angular-generated-client
description: Implement a US in Angular using only the generated TypeScript client and the generated mock.
---

# Angular with generated client

- Pin Angular 22 (exact 22.x) in `package.json`: every `@angular/*` dependency is an exact version (no `^` or `~`), with `save-exact=true` in `.npmrc`. The `angular-pin` gate checks it. Use standalone components and signals.
- Depend on the contracts npm package at the exact contract version of the US.
- Never write DTOs by hand. The generated `@team/contracts` package holds types only (openapi-typescript): declare type aliases of them in one file (for example `api-types.ts`, aliasing the contract `Error` to avoid the global `Error`) and write no interfaces with fields of your own. Map generated types to view models in adapters only if needed.
- Until the backend is ready, run the Prism/MSW mock generated from the same spec.
- Neutral components. Leave `stacks/angular/design-system/` untouched until the client provides it.
- Follow the socket-pattern (MVVM hexagonal) when the project adopts it.
- Tag tests with `US-xxx/AC-yy`; the `ac-coverage` gate requires the story id in the reference.

## Pitfalls seen in generated code
- A native `type="date"` input reports `''` while a date is only partly typed. Never write the model back to the element from the `(input)` handler; set the element value only on load or reset.
- Router navigation state (`history.state`) is restored on reload and Back/Forward. A one-time message must be accepted only from navigations the app started (`trigger === 'imperative'`, no `replaceUrl`) and removed from the history entry once shown; test it with the real initial navigation and popstate, not only `navigateByUrl`.
- Client validation must follow the backend rules exactly or stay out of the way: for "blank" use the backend's definition (Java `String.isBlank` is not `trim()`), count Unicode code points for length, and always show a backend 400.
- Cancel in-flight requests with the component and the route parameter (`takeUntilDestroyed`, `switchMap`) so a late response cannot overwrite state or navigate.
- SPA routes must not collide with API paths on the same origin (prefix them, for example `/app`); the dev proxy forwards only the API paths.
- After a failed load or a retry move focus to the status or alert region; jsdom cannot show partial date entry, focus or history behaviour, so verify those in a real browser once.

## Internationalisation (i18n, mandatory from the first screen)
- Use Transloco: `provideTransloco` with `en` as source and `public/i18n/<locale>.json`; templates use the `transloco` pipe/directive, never literal text.
- Keep keys identical across locales (gate `i18n-parity`); follow the `ux-localisation` skill for copy and glossary.
- Format dates, numbers and currency with locale-aware pipes; no manual string formatting.
- API errors arrive as codes; map them to translated messages in the frontend.

## Authentication (when the project has it)
- Auth is handled by the backend with a session cookie. Do not implement login, tokens or refresh in Angular.
- Use an HTTP interceptor that sets `withCredentials: true` and handles CSRF (`withXsrfConfiguration`); on 401 redirect to the backend login endpoint.
