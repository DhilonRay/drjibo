# Security Policy

## Reporting a Vulnerability

If you find a security issue or exposed credential in Dr. Jibo (`drjibo`), please report it privately to **[roydhilon@gmail.com](mailto:roydhilon@gmail.com)** with `[Security Report] drjibo` in the subject line.

## Secret Handling

- Keep all Firebase client config and `GEMINI_API_KEY` in environment variables (never in source control).
- Android release signing credentials must be passed via `DRJIBO_KEYSTORE_PATH`, `DRJIBO_STORE_PASSWORD`, `DRJIBO_KEY_ALIAS`, and `DRJIBO_KEY_PASSWORD`.
- Always deploy and enforce `firestore.rules` with Firebase Authentication enabled.
