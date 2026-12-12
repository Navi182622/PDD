#!/usr/bin/env bash
set -euo pipefail

mkdir -p reports/appium
nohup appium --address 127.0.0.1 --port 4723 > reports/appium/appium_server.log 2>&1 &
APPIUM_PID=$!
trap 'kill $APPIUM_PID 2>/dev/null || true' EXIT

for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:4723/status >/dev/null; then
    break
  fi
  sleep 1
done

if ! curl -sf http://127.0.0.1:4723/status >/dev/null; then
  echo "=== APPIUM SERVER FAILED TO START ==="
  cat reports/appium/appium_server.log || true
  exit 1
fi

pytest tests/appium/test_appium.py \
  --junitxml=reports/appium/junit.xml \
  --tb=short \
  -v

if [ -d "android/app/build/test-results/testDebugUnitTest" ]; then
  mkdir -p reports/appium/native-unit-tests
  cp -r android/app/build/test-results/testDebugUnitTest/* reports/appium/native-unit-tests/ || true
fi
