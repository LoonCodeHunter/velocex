# Contributing to Velocex

Velocex is an original interoperability toolkit. Keep the core framework-independent and avoid reimplementing APIs owned by React, React DOM, React Aria or third-party motion engines.

## Development

1. Install Node.js 22 and run `npm ci`.
2. Edit canonical TypeScript source under `src/`.
3. Add or update tests under `tests/` and examples under `examples/`.
4. Run `npm run build`, `npm run typecheck`, `npm test` and `npm run check`.
5. Inspect `npm pack --dry-run` before changing package contents.
6. If public APIs change, update package docs and examples, then sync and verify the separate companion website from its own project root.

## API design requirements

- One canonical implementation per API; entry points re-export it.
- Preserve external package references and behaviours.
- Detect installed API availability instead of assuming version parity.
- Keep external engines optional and consumer-owned.
- Validate arguments and expose cleanup for owned resources.
- Add tests for failure, cancellation and disposal paths.
- Do not claim a third-party integration is certified without testing its real supported versions.

## Licensing and release

Velocex is distributed under the MIT License in `LICENSE`; package metadata must continue to use the `MIT` SPDX identifier. Check third-party notices and provenance when adding dependencies. Publishing and website deployment are manual owner actions; owner release procedures are intentionally kept out of public package and repository documentation.
