// Summarizes cost, latency and token use of `claude plugin eval ... --keep-temp --json <file>`.
// Usage: node scripts/eval-cost.mjs <result.json>...
import fs from 'node:fs';
import path from 'node:path';

const runs = new Map();
for (const file of process.argv.slice(2)) {
  for (const { name, arms } of JSON.parse(fs.readFileSync(file, 'utf8')).cases) {
    runs.set(name, [...(runs.get(name) ?? []), ...arms.with.map(measure)]);
  }
}
if (!runs.size) throw new Error('no runs: pass at least one result file');

console.log('| Case | Runs passed | Cost, $ | Seconds | Input | Cache write | Cache read | Output | API calls | Tool calls |');
console.log('| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |');
for (const [name, list] of [...runs].sort()) {
  const cell = (key, digits = 0) => {
    const values = list.map(run => run[key]).sort((a, b) => a - b);
    const show = value => value.toFixed(digits);
    return `${show(median(values))} (${show(values[0])}–${show(values.at(-1))})`;
  };
  console.log(`| ${[name, `${list.filter(run => run.passed).length}/${list.length}`, cell('cost', 3), cell('seconds'), cell('input'), cell('cacheWrite'), cell('cacheRead'), cell('output'), cell('apiCalls'), cell('toolCalls')].join(' | ')} |`);
}

function measure(run) {
  const root = path.dirname(path.dirname(run.tracePath));
  const result = readLines(run.tracePath).findLast(line => line.type === 'result');
  if (!result) throw new Error(`${run.tracePath}: the run has no result`);
  const total = key => Object.values(result.modelUsage).reduce((sum, usage) => sum + usage[key], 0);
  const transcripts = path.join(root, 'config/projects');
  const messages = fs.readdirSync(transcripts, { recursive: true })
    .filter(file => file.endsWith('.jsonl'))
    .flatMap(file => readLines(path.join(transcripts, file)))
    .map(line => line.message)
    .filter(message => message?.role === 'assistant');
  const tools = messages.flatMap(message => message.content).filter(block => block.type === 'tool_use');
  return {
    passed: run.passed,
    cost: result.total_cost_usd,
    seconds: run.durationSeconds,
    input: total('inputTokens'),
    cacheWrite: total('cacheCreationInputTokens'),
    cacheRead: total('cacheReadInputTokens'),
    output: total('outputTokens'),
    apiCalls: new Set(messages.filter(message => message.usage).map(message => message.id)).size,
    toolCalls: new Set(tools.map(tool => tool.id)).size,
  };
}

function median(sorted) {
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

function readLines(file) {
  return fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line));
}
