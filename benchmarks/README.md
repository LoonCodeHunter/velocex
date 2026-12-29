# Velocex numerical benchmark corpus

This repository includes a deterministic JSONL workload for exercising Velocex's N-dimensional vector and integration code. Each row contains 32–128 dimensional position, velocity and acceleration vectors plus a time step. The values are synthetic test inputs, not scientific measurements or real-world telemetry.

Run the benchmark:

```bash
npm run benchmark
```

Regenerate the corpus (same seed and default record count):

```bash
node benchmarks/generate-corpus.mjs
```

Generate a smaller/larger local dataset:

```bash
node benchmarks/generate-corpus.mjs 1000
```

The corpus is deliberately included in the complete source ZIP to provide a reproducible, meaningful workload. It is excluded from the published npm package so consumers do not download benchmark data they do not need. Benchmark output is informational and is not a performance guarantee.
