#!/bin/sh
# Runs the sorting server on this computer with free AI models. FOR MADE-UP NOTES ONLY:
# free models may store what they're sent and learn from it. See README.md for the settings real users need.
set -e
cd "$(dirname "$0")/.."
[ -f dist/server-app/server/_expo/routes.json ] || npm run server:build
export PALLOW_AI_MODELS="${PALLOW_AI_MODELS:-nvidia/nemotron-3.5-super-vl:free,particle-ai/particle-1:free}"
[ -n "$PALLOW_AI_EXTRA" ] || export PALLOW_AI_EXTRA='{"reasoning":{"enabled":false}}'
export PALLOW_AI_MAY_KEEP_NOTES=yes
exec node --env-file=../.env node_modules/expo/bin/cli serve dist/server-app --port "${PORT:-8082}"
