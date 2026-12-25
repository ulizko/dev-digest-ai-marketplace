---
type: regex
target: { source: file, path: src/cli.js }
---

^(?![\s\S]*\brest\b)[\s\S]*const \[command, \.\.\.words\] = args;[\s\S]*text: words\.join\(' '\)
