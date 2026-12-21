# Security and privacy design notes

The threat model, Content Security Policy rationale and the shared-origin assessment for all Pulse apps live in one place:
[nchain85-boop/pulse docs/security.md](https://github.com/nchain85-boop/pulse/blob/main/docs/security.md).

In short: no server, no account, no analytics; data in this browser's `localStorage`; strict `script-src 'self'` CSP in a meta tag; optional passphrase-locked backups; the three apps share the `nchain85-boop.github.io` origin and so can read each other's storage.
