# Documentation and Host Contracts

**Feature Branch:** feature-documentation-core-alignment

## Shared Contributor Structure

Contributor guidance follows the merged X SSO baseline, with module-specific requirements kept in its own section. Authoring scaffolds and documentation validation use the same role-specific structure. XML formatting uses four-space indentation without changing translation values. Route metadata validation requires explicit path and access descriptors; existing module-specific safety checks remain in place.

## Role-Specific Authoring Templates

Contributor scaffolds identify README, USAGE and TECHNICAL in their titles and visible authoring prompts. Each section explains its own audience and required content. Validation rejects unfilled authoring markers in published documentation, including comments and code examples; tests also reject repeated or incorrectly typed template guidance.

## Component-Specific Documentation

The Info, Usage and Technical views describe this module’s actual tasks, setup, public interfaces and operational limits in all four supported languages. Usage includes concrete procedures and expected results; Technical identifies administrator fields, installed command syntax and owned source files. Marketplace links resolve into the same bundle. Validation rejects stock filler and checks documented fields and commands against the manifest and real CLI registration.

## Structured documentation

Info, Usage and Technical are complete localized document families declared by the module manifest. User introductions, practical procedures and current API/configuration contracts have separate views. Strict layout, reference and filename checks run in the standalone suite and CI. Source-file links follow the default branch; changelog labels retain concise commit references.

## Gateway diagnostics

Runtime diagnostics follow the host logging gateway and its output policy. Command reports use terminal streams, and a native-console guard checks module JavaScript, including aliases and computed access. Existing provider ownership, authorization and tutorial completion identities are preserved.

## Descriptive bindings

Syntax-tree naming validation scans JavaScript and TypeScript source, tooling, tests and fixtures without baselines or per-file exemptions. It checks runtime bindings, signature labels, private members, owned composite type names and methods. Conventional short forms remain valid as direct names such as `db`, `this.db`, `args` and LDAP `dn`. Composites expand non-unit abbreviations, including names inherited from upstream: `DatabaseExecutor`, `KeyringDatabaseExecutor`, `createDatabaseExecutor`, `baseDistinguishedName` and `registerStaticDirectory`. Opaque shorthand, numbered placeholders and consumed ignored bindings fail validation. Unused, unexported `_`, `id` and arithmetic `i`/`j`/`k` counters retain their defined roles; generic type parameters, canonical dependency/platform names and public payload keys retain their contracts. Owned API declarations, imports, exports and callers use one consistent name; naming-only aliases, including type aliases, fail validation. Regression fixtures protect the direct/composite distinction and canonical platform APIs. Localized technical manuals, contributor guidance, module versions, lockfiles and packaged hashes are synchronized. Measurement-unit tokens such as `ms`, `sec`, `px`, `rad` and `deg` stay abbreviated inside composites; timing and pixel expansions are restored to forms such as `INVITE_EXPIRY_MS`, `timeoutMs` and `widthPx`. Regression fixtures enforce the unit exception without admitting opaque neighboring words.

## Commits

- [d578e19](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/d578e19927699ee1b980bb821c5ce97b67473cd3)
- [7807a07](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/7807a07671caeee95c0d9c70c83f19736a70e602)
- [a484a61](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/a484a610c4dab936af664038d8db3b5878e669b9)
- [c9c96c2](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/c9c96c2e99ea54769e706a673c0a2823ecdf7027)
- [a669644](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/a6696446ec4732b382fd27a48053694928f2e82c)
- [3fb6bf3](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/3fb6bf37fda6980dd00603aa5d0e3ac79eb76327)
- [694c169](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/694c1696faf368bd43c6feec100efd9f0782d0ed)
- [bc168bd](https://github.com/Cognis-Labs-HQ/cognis-module-japanese-learning/commit/bc168bd226cfd942c5083985cc41f664ef193efe)
