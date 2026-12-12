# Security and privacy

Open a private advisory from **Security → Report a vulnerability** if the repository has
enabled it. Otherwise ask the maintainer for a private channel without disclosing details
in a public issue. Include the affected version, browser, impact, and reproduction using
synthetic inputs. Never include personal data or credentials in a report. The current
release is the supported line on a best-effort basis.

No backend, analytics, or third-party assets. The hosting provider can log normal
page loads. The app does not intentionally send user input to the host. Trust the
origin you load it from, especially before opening sensitive files; use a verified
release on localhost if appropriate. Exports are ordinary unencrypted files.

Inspections and templates are deliberately stored locally to support offline use.
Anyone with access to the browser profile or its backups may be able to read them.
Use Data & templates to clear the archive, and manage off-device copies separately.
The original GiroVerbale backup format is accepted by design.

Browser storage is isolated by **origin**, not by path. GitHub Pages project sites
under one account can share an origin. Treat that hosted instance as a synthetic demo
and use a dedicated HTTPS origin or a dedicated localhost port for real work. The app
is not intended for highly sensitive records on a shared browser profile.
