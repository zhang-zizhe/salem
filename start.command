#!/bin/sh
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null 2>&1; then
  echo "请先安装 Node.js 18 或更新版本 https://nodejs.org/"
  exit 1
fi
if [ "$(uname -s)" = Darwin ]; then
  (sleep 1 && open "http://localhost:${PORT:-1692}/") &
fi
exec node server.js
