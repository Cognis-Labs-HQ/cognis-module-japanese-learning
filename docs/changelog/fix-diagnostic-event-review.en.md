# Review for hardcoded error logs

**Feature Branch:** fix-diagnostic-event-review

## Check new error logs in pull requests

Automated review flags new error and fatal log messages that contain hardcoded prose. Use stable event IDs and structured metadata for diagnostics.

## Update diagnostic review

The check resolves log messages and aliases within their lexical scope. Git or checkout history may be unavailable on some runners, so CI reports a skipped comparison and continues.

## Commits

- [7781ef1](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/7781ef184251f4187bef5e1647956d0279c5c99f)
- [27b083f](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/27b083ffecfb24cd7b0b42277118b03bd17f4cbb)
