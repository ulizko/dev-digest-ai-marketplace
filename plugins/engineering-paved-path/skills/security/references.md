# Security Skill — References and Sources

The OWASP standards this skill follows.

---

## OWASP Official Resources

### OWASP Top 10:2025
- **Official page**: https://owasp.org/Top10/2025/en/
- **Introduction**: https://owasp.org/Top10/2025/0x00_2025-Introduction/
- **What's new in 2025**:
  - A03 expanded to "Software Supply Chain Failures" (was "Injection" at #3)
  - A10 is new: "Mishandling of Exceptional Conditions" (24 CWEs)
  - Broken Access Control remains #1
  - Security Misconfiguration moved from #5 to #2

### OWASP Top 10 2025 Categories

| # | Category | CWEs | % Apps Affected |
|---|----------|------|-----------------|
| A01 | Broken Access Control | 40 | 3.73% |
| A02 | Security Misconfiguration | 16 | 3.00% |
| A03 | Software Supply Chain Failures | 5 | New |
| A04 | Cryptographic Failures | 32 | 3.80% |
| A05 | Injection | 38 | — |
| A06 | Insecure Design | — | — |
| A07 | Authentication Failures | 36 | — |
| A08 | Software/Data Integrity Failures | — | — |
| A09 | Security Logging & Alerting Failures | 5 | — |
| A10 | Mishandling of Exceptional Conditions | 24 | New |

### ASVS 5.0 (Application Security Verification Standard)
- **Official project**: https://owasp.org/www-project-application-security-verification-standard/
- Three verification levels: L1 (all apps), L2 (sensitive data), L3 (critical systems)

### OWASP Agentic AI Security (2026)
- 10 risk categories for AI-powered applications (ASI01–ASI10)
- Covers prompt injection, tool misuse, identity abuse, supply chain, code execution, memory poisoning, inter-agent comms, cascading failures, human-agent trust, rogue agents
