#!/bin/sh
# Prints the git tree hash of the working tree (tracked and untracked, not
# ignored) without touching the real index. Run it inside the repository.
set -eu
cd "$(git rev-parse --show-toplevel)"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
index=$(git rev-parse --git-path index)
if [ -f "$index" ]; then cp "$index" "$tmp/index"; fi
GIT_INDEX_FILE=$tmp/index git add -A
GIT_INDEX_FILE=$tmp/index git write-tree
