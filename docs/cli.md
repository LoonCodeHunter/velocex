# Velocex CLI

The `velocex` binary is included in the npm package.

```sh
velocex init [directory]
velocex add react
velocex add react-aria
velocex add motion --driver gsap
velocex examples
velocex examples reactive-state src/reactive-state.mjs
velocex inspect
velocex doctor
velocex build
velocex test
velocex --help
velocex version
```

- `init` creates a starter `package.json`, README and runnable ESM source file. It refuses to overwrite existing starter files.
- `add react` and `add react-aria` update the current project's dependency list and create/update `velocex.config.json`. They run `npm install` by default; `--no-install` only updates files.
- `add motion --driver` accepts `native`, `motion`, `framer-motion`, `gsap` or `react-spring`. It records the selected engine and adds the corresponding external dependency when one is required. It does not claim to install a Velocex-native driver for that engine.
- `examples` lists the curated Node examples shipped with the package. `examples <name> [file]` copies one into the current project and refuses to overwrite an existing destination. Install Velocex in that project before running the copied file.
- `inspect` prints package entry points and checks whether optional integrations resolve from the current project.
- `doctor` checks Node, package metadata, the TypeScript compiler and native Web Animations availability. `INFO` is an environment capability notice; it is not a failing requirement.
- `build` runs the package's TypeScript build.
- `test` builds first, then executes the package test suite.
- `help`/`--help` lists commands and options; `version`/`--version` reports the installed package version.

Commands validate arguments, report errors and set non-zero exit codes on failure. `add` may contact the npm registry unless `--no-install` is used.
