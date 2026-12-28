# NOVA V3 security review

- Gitleaks 8.24.3 scanned all locally fetched Git refs with `gitleaks git --log-opts="--all" --redact .`. No matches. A scanner cannot rule out every embedded password or recover deleted remote branches.
- npm audit reported zero known vulnerabilities for the web and advisor lockfiles. pip-audit checked the two pinned requirements lists with --no-deps --disable-pip. The active pipeline had no known findings. Legacy pins initially flagged Streamlit PYSEC-2026-2285 and LightGBM CVE-2026-92786. Streamlit was raised to 1.54.0 and the unused LightGBM experiment disabled. The repeat scan had no known findings. The direct pin scan does not cover every transitive package.
- The hosted build uses same-origin scripts and styles, self and data fonts and images, and blocks objects, frames, base URLs and forms targeting remote endpoints. Offline HTML hashes bundled scripts and styles. The logo is build-time repository SVG. User text renders as text. CSV exports escape quotes and guard formula prefixes. Imported sales are size-limited to 10 MB and campaign backups to 2 MB.
- Workflows default to contents read. Only the main deployment job can write Pages and request an identity token. Actions use commit pins and checkout credentials are not persisted. Bot secrets are scoped to the main scheduled or explicitly enabled dispatch step. No live send was tested.
- Browser storage is device-local and unencrypted. Do not enter real personal data or secrets. Back up campaigns before clearing browser storage. Report sensitive issues privately to the repository owner.

## Release model and import boundaries

The optional Node job downloads pinned Qwen2.5 1.5B Instruct GGUF weights, checks SHA-256, uses a prebuilt CPU runtime and selects from validated action keys. No inference API, personal data or paid service is used. Import only anonymous line items. Aggregates including product labels are saved in localStorage. Clear them on shared devices. The local CSV parser accepts unquoted comma-separated fields and validates ISO dates, invoice consistency, numeric limits and column counts. Do not put personal identifiers in product labels.
