#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
model="${RUNNER_TEMP:-$PWD/node_modules}/nova-qwen.gguf"
npm ci --ignore-scripts --no-fund --no-audit
curl --fail --location --silent --show-error --retry 2 --max-time 240 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/91cad51170dc346986eccefdc2dd33a9da36ead9/qwen2.5-1.5b-instruct-q4_k_m.gguf' -o "$model"
echo "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e  $model" | sha256sum --check
node run.mjs "$model" ../web/public/data.json
