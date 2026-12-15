#!/bin/sh
set -eu

project_dir=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
cd "$project_dir"

# Prefer the project-local tools when Node is not installed system-wide.
if [ -x "$project_dir/node_modules/.clinsight-runtime/bin/node" ]; then
  PATH="$project_dir/node_modules/.clinsight-runtime/bin:$PATH"
  export PATH
fi

if ! command -v node >/dev/null 2>&1; then
  echo 'Node.js is required. Install it, then run this launcher again.' >&2
  exit 1
fi

cd "$project_dir/apps/user"
if [ ! -f node_modules/next/dist/bin/next ]; then
  echo 'Project dependencies are missing. Run pnpm install from clinsight-web first.' >&2
  exit 1
fi
exec node node_modules/next/dist/bin/next dev --hostname 127.0.0.1 --port 3002
