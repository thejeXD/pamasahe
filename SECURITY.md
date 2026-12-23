# Security Policy

## Architecture Note

**PAMASAHE** is a 100% client-side, local-first Progressive Web App (PWA). It does not run a backend server, does not collect user accounts or credentials, and stores all trip history, custom fare matrices, and settings exclusively in the user's browser (`IndexedDB` and `localStorage`).

## Supported Versions

| Version | Supported |
| ------- | --------- |
| `2.x` (`main`) | Yes |
| `1.x` (legacy) | No |

## Reporting a Vulnerability

If you discover a security issue (such as an XSS vector, unsafe backup import handling, or dependency vulnerability):

1. **Do not** open a public issue with exploit details.
2. Report it privately using [GitHub Security Advisories](https://github.com/thejeXD/pamasahe/security/advisories/new) on this repository.
3. Include a clear description of the issue, steps to reproduce, and any suggested fix.

Reports will be reviewed and addressed by the maintainer as promptly as possible.
