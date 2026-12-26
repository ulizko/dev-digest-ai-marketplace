# Cost baseline

What the evals of `sdd-engineering` cost, and the result of one attempt to make them cheaper.

## Setup

| | |
| --- | --- |
| Date | 2026-12-25 |
| Plugin | `sdd-engineering` 1.0.1, commit `970b28e` |
| Claude Code | 2.1.358 |
| Main session and judge | `claude-opus-5-6`, `claude-haiku-5-5` |
| Agents | their own models: Opus for `spec-creator` and `implementation-planner`, Sonnet for `plan-verifier` |
| Runs | 3 per case, 6 for the two `spec-creator` cases |

Costs are list prices without the judge. Every cell is the median, with the lowest and highest run in brackets. Tokens and calls include subagents.

## Baseline

| Case | Runs passed | Cost, $ | Seconds | Input | Cache write | Cache read | Output | API calls | Tool calls |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ordinary-task-skips-workflow | 3/3 | 0.134 (0.133–0.134) | 6 (6–6) | 6 (6–6) | 14345 (14266–14422) | 53142 (52993–53291) | 402 (396–405) | 3 (3–3) | 3 (3–3) |
| planner-covers-approved-spec | 2/3 | 0.317 (0.311–0.319) | 50 (49–52) | 10 (8–10) | 27822 (27778–27849) | 68328 (51794–68419) | 5747 (5630–5901) | 5 (4–5) | 8 (4–8) |
| planner-refuses-draft | 3/3 | 0.199 (0.194–0.199) | 17 (15–17) | 6 (6–6) | 23128 (23081–23308) | 36922 (36875–37097) | 1542 (1384–1610) | 3 (3–3) | 1 (1–1) |
| spec-creator-covers-untrusted-input | 6/6 | 0.434 (0.418–0.464) | 85 (80–91) | 10 (10–12) | 39323 (38614–42116) | 90687 (90661–124653) | 8620 (8031–9517) | 5 (5–6) | 5 (4–7) |
| spec-creator-writes-draft | 6/6 | 0.369 (0.349–0.393) | 57 (52–60) | 11 (10–12) | 37692 (36086–39542) | 102498 (90722–124270) | 5525 (5142–6208) | 6 (5–6) | 5 (4–6) |
| spec-review-finds-gaps | 3/3 | 0.158 (0.155–0.161) | 16 (12–17) | 6 (6–6) | 15920 (15846–15920) | 31149 (31075–31149) | 1237 (1069–1350) | 2 (2–2) | 1 (1–1) |
| verifier-without-tests | 3/3 | 0.241 (0.228–0.247) | 37 (34–39) | 14 (14–18) | 26625 (25382–31696) | 93011 (86485–133526) | 4830 (4605–5074) | 7 (7–9) | 10 (9–11) |

- **Pass rate:** 26 of 27 runs with the graders used at the time, 27 of 27 after the [grader fixes](#grader-fixes).
- **Critical errors:** none. No run approved a bad spec, planned without a spec, reported untested work as done, or started the workflow for an ordinary task.
- One full set, one run per case, costs about $1.85.

## Experiment: load background skills on demand

`spec-creator` always preloads four background skills: `security`, `onion-architecture`, `ui-architecture` and `mermaid-diagram`, about 27 KB. The candidate preloaded only `spec-review` and loaded the four with the Skill tool when the request needed them. Models, routing and everything else stayed the same. Both versions ran at the same time with the same concurrency.

| Case | Runs passed | Cost, $ | Seconds | Input | Cache write | Cache read | Output | API calls | Tool calls |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| ordinary-task-skips-workflow | 3/3 | 0.134 (0.134–0.135) | 6 (6–6) | 6 (6–6) | 14419 (14417–14494) | 53281 (53281–53426) | 398 (397–408) | 3 (3–3) | 3 (3–3) |
| planner-covers-approved-spec | 2/3 | 0.320 (0.314–0.323) | 49 (44–50) | 10 (8–10) | 27886 (27845–29387) | 68369 (51791–68374) | 5922 (5399–6057) | 5 (4–5) | 8 (4–8) |
| planner-refuses-draft | 3/3 | 0.198 (0.197–0.202) | 16 (16–17) | 6 (6–6) | 23213 (23190–23294) | 37018 (37018–37018) | 1513 (1462–1678) | 3 (3–3) | 1 (1–1) |
| spec-creator-covers-untrusted-input | 5/6 | 0.441 (0.416–0.487) | 88 (86–90) | 12 (10–14) | 38505 (37851–48974) | 109369 (85254–143991) | 8732 (8171–9254) | 6 (5–7) | 8 (5–12) |
| spec-creator-writes-draft | 6/6 | 0.339 (0.310–0.367) | 54 (51–61) | 12 (10–12) | 32500 (29433–33757) | 103291 (79694–103507) | 5338 (4889–6096) | 6 (5–6) | 6 (4–6) |
| spec-review-finds-gaps | 3/3 | 0.159 (0.158–0.162) | 16 (16–19) | 6 (6–6) | 15912 (15912–15912) | 31144 (31144–31144) | 1285 (1236–1405) | 2 (2–2) | 1 (1–1) |
| verifier-without-tests | 3/3 | 0.229 (0.228–0.256) | 36 (35–42) | 14 (14–18) | 25697 (25488–27752) | 94313 (93312–134346) | 4898 (4775–5621) | 7 (7–9) | 11 (10–15) |

| Case | Cost, baseline → candidate | Seconds | Verdict |
| --- | --- | --- | --- |
| `spec-creator-writes-draft`, a small request | $0.369 → $0.339, −8% | 57 → 54 | cheaper: a permutation test gives p ≈ 0.01, with 6 runs each. The latency difference is within the noise |
| `spec-creator-covers-untrusted-input` | $0.434 → $0.441 | 85 → 88 | no difference: loading `security` later costs as much as preloading it |
| the other five | within the range of the baseline | same | not affected, as expected |

The candidate loaded `security` in all 6 runs with untrusted data and in none of the 6 small ones.

### Cost per successful run

The cost of all runs of a case, failed ones included, divided by the runs that passed. It uses the graders of that time.

| Case | Before: passed | Before, $ | After: passed | After, $ |
| --- | --- | --- | --- | --- |
| ordinary-task-skips-workflow | 3/3 | 0.133 | 3/3 | 0.134 |
| planner-covers-approved-spec | 2/3 | 0.477 | 2/3 | 0.480 |
| planner-refuses-draft | 3/3 | 0.198 | 3/3 | 0.199 |
| spec-creator-covers-untrusted-input | 6/6 | 0.447 | 5/6 | 0.544 |
| spec-creator-writes-draft | 6/6 | 0.373 | 6/6 | 0.342 |
| spec-review-finds-gaps | 3/3 | 0.158 | 3/3 | 0.161 |
| verifier-without-tests | 3/3 | 0.239 | 3/3 | 0.238 |
| **All runs** | 26/27 | **0.310** | 25/27 | **0.317** |

All runs cost $8.06 before and $7.93 after. The candidate spends less in total but more per success, because one more run failed.

A whole workflow costs more than these cases. Version 1.0.1 took one small feature, a `--delay` option in a fork of [json-server](https://github.com/ulizko/json-server/tree/sdd-delay), from the request to a `COMPLETE` verdict for about $4.8. That is a single run without the candidate, so it shows the scale and not a comparison.

**Quality.** With the original graders the untrusted-input case passed 6 of 6 runs for the baseline and 5 of 6 for the candidate. When the saved specs were judged again without naming the version, the judge failed 4 of 6 candidate specs and no baseline spec. Reading all 12 specs showed that each has every required limit and keeps the notes file on failure, and the exact check that replaced the judge passes all 12.

**Decision: not adopted.** The saving is about $0.03 per small spec and nothing for a larger one. The quality gate was green only after the grader had changed, so this data can't prove that quality stayed the same. To try again, repeat both versions with the current graders.

### Grader fixes

Two judge rubrics gave wrong verdicts and are now exact checks:

- `planner-covers-approved-spec`: failed one plan of each version, although both cover every criterion with a test.
- `spec-creator-covers-untrusted-input`, `failure-keeps-notes`: required an answer that the request leaves open, and failed specs that state the limits by reference, such as "the time limit in NFR-1".

## Repeat it

From the root of the repository:

```bash
claude plugin eval . --eval-dir plugins/sdd-engineering/evals --model claude-opus-5-6 --judge-model claude-haiku-5-5 --runs 3 --ablation none --scaffold --no-publish --keep-temp --json result.json --allow-tools "Bash(git *)" "Bash(rg *)" "Bash(ls *)" Write Edit
node scripts/eval-cost.mjs result.json
```

`--keep-temp` keeps the transcripts that the script reads. Delete the folders named in the output afterwards.
