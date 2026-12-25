#!/bin/sh
# Matches the raw hook JSON so that no JSON parser is needed. In it a newline
# or tab inside the command is the two characters \n or \t.
input=$(sed -E 's/"description"[[:space:]]*:[[:space:]]*"([^"\\]|\\.)*"//')
printf '%s' "$input" | grep -Eq '"agent_type"[[:space:]]*:[[:space:]]*"sdd-engineering:implementer"' || exit 0
start='(^|[^A-Za-z0-9_-]|\\[nt])'
space='([[:space:]]|\\t)+'
value='(\\"[^"]*\\"|[^[:space:]]+)'
verb='(commit|push|reset|checkout|switch|restore|rebase|merge|stash|clean)'
if printf '%s' "$input" | grep -Eq "${start}git(${space}-[^[:space:]]+(${space}${value})?)*${space}${verb}([^A-Za-z0-9_-]|\$)"; then
  echo "implementer: only the main session may change git history or discard changes" >&2
  exit 2
fi
exit 0
