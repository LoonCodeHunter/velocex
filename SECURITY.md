# Security policy

Velocex is a developer library. Do not place API keys, npm tokens, GitHub tokens, credentials or private customer data in source files, examples, tests, documentation or issue reports.

## Reporting

Use GitHub's private vulnerability reporting for the package repository when it is enabled. If it is unavailable, contact the repository maintainer privately before sharing sensitive details. Do not post exploit instructions or credentials in a public issue.

## Maintainer guidance

- Keep secrets out of Git and npm tarballs.
- Review dependency and lock-file changes.
- Validate external adapter inputs and do not execute arbitrary code from documentation examples.
- Keep DOM observation and animation resources disposable.
- Test cancellation, unmount and cleanup paths.
- Review the package contents with `npm pack --dry-run` before any release.
