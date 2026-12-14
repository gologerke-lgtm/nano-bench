# nano-bench

[![CI](https://github.com/gologerke-lgtm/nano-bench/actions/workflows/ci.yml/badge.svg)](https://github.com/gologerke-lgtm/nano-bench/actions/workflows/ci.yml)

**Zero-dependency concurrent HTTP load generator and latency percentile (p50/p95/p99) benchmarking engine for Node.js.**

Part of the zero-dependency **[nano-ops-cli](https://github.com/gologerke-lgtm/nano-ops-cli)** DevSecOps ecosystem.

## Installation

~~~bash
git clone https://github.com/gologerke-lgtm/nano-bench.git
cd nano-bench
npm link
~~~

## Usage

~~~js
import { runBenchmark } from "nano-bench";

const result = await runBenchmark({
  url: "http://localhost:4100/health",
  requests: 200,
  concurrency: 20
});
console.log(result.latencyMs);
~~~


## Testing

~~~bash
npm test
~~~

## License

MIT
