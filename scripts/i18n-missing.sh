#!/bin/sh
# Bundles scripts/i18n-missing.ts for node with the phone-only modules stubbed out, then runs it.
set -e
T=$(mktemp -d)
echo "module.exports = { Platform: { OS: 'node', select: (o) => o.default } };" > "$T/rn.js"
npx -y esbuild "$(dirname "$0")/i18n-missing.ts" --bundle --platform=node --alias:react-native="$T/rn.js" \
  --external:'expo*' --external:'@supabase/*' --external:'react-native-*' --external:'@react-native*' --external:'@maplibre/*' \
  --outfile="$T/m.js" --log-level=error
for m in $(grep -o 'require("[^"]*")' "$T/m.js" | sed 's/require("//; s/")//' | sort -u); do
  mkdir -p "$T/nm/$m"
  echo "module.exports = new Proxy(function(){}, { get: (t, k) => (k === '__esModule' ? false : new Proxy(function(){}, { get: () => () => {}, apply: () => undefined })), apply: () => undefined });" > "$T/nm/$m/index.js"
done
NODE_PATH="$T/nm" node "$T/m.js" "${1:-ru}"
