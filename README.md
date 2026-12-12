# Field Checklist Offline

Take an inspection checklist into the field, record what you find, and leave with a printable report. No account or backend. Start with **Try an example** to explore the workflow without entering real data.

## Use it

1. Select a built-in checklist or create/import a template.
2. Mark each check **OK**, **Needs review**, or **N/A**. Leave it unanswered if you did not check it. Add notes or assign actions and due dates.
3. Open **Preview report** and print or save to PDF with your browser. You can also export CSV.
4. Use **Data & templates** to make a JSON backup, restore copies, or delete the current local archive. Backups and exports are not encrypted.

Load the app online once and wait for **Offline ready** before relying on it in the field. The first release was called GiroVerbale. The English edition can import version 1 GiroVerbale JSON backups; it does not automatically access an archive on another website.

## Run or contribute

Requires Node.js 24+ for development, no package installation.

```sh
npm test
npm run build
npm start
```

Open http://localhost:4173. The deployable files are in `dist/`. See [CONTRIBUTING.md](CONTRIBUTING.md) to add a synthetic checklist. The built-in checklists are examples, not evidence of legal compliance.

## Data

Records and templates are stored **unencrypted** in this browser profile. Do not enter sensitive data on a shared device or assume that clearing the app deletes backups or files already printed or downloaded. Internet access is needed to retrieve the app on the first visit; hosting may log standard page requests, but the app does not upload records, include analytics, or use external runtime dependencies. See [SECURITY.md](SECURITY.md).

MIT, see [LICENSE](LICENSE).

**Shared hosting:** treat a GitHub Pages instance as a demo. Repository pages under one account can share a browser origin, so use a dedicated HTTPS origin or dedicated localhost port for real records.
