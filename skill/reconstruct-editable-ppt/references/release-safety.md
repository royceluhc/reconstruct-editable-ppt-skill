# Release Safety

Use this profile when a skill, example, test, report, or reconstruction artifact may leave the local approved environment.

## Separate internal provenance from public provenance

Internal working files may record exact source paths, business names, dates, speaker notes, and supplied assets when access is authorized. Public or external artifacts must instead use generic fixture names and relative labels such as `fixtures/sample-reference.png`.

Do not copy an internal source ledger into a public package. Create a separate public ledger containing only:

- generic fixture identifiers;
- synthetic or licensed example status;
- tool and version information that is safe to disclose;
- validation results that cannot identify a person, organization, project, customer, brand, product launch, meeting, or local machine.

## Public-safe script settings

- Keep the default `--path-mode basename`; do not use `--path-mode absolute` in shared logs.
- Use `compare-rendered-slides.mjs --public-safe` to suppress reference/render/difference image output.
- Use `extract-transparent-assets.mjs --public-safe` to replace semantic asset names with generic numbered names.
- Use `--debug` only during local troubleshooting. Debug output may contain stack traces and local paths and must not be pasted into public issues or release logs.

## Artifacts that require removal or explicit review

Before release, remove or separately review:

- reference screenshots and rendered slide previews;
- PPTX, PDF, Word, spreadsheet, archive, and image binaries;
- speaker notes and document properties;
- source ledgers, comparison images, OCR output, manifests, and logs;
- absolute paths, usernames, email addresses, phone numbers, secrets, internal names, and meaningful business dates;
- official logos, trademarks, photographs, proprietary fonts, product interfaces, and other licensed assets.

## Blocking preflight

Run the public generic candidate-side scan:

```bash
node scripts/release-preflight.mjs \
  --target /path/to/release-candidate \
  --output /tmp/release-preflight-report.json
```

The command must exit successfully with `status: pass`. By default it blocks common personal paths, email addresses, phone numbers, secret patterns, and rendered/document binaries. `--allow-binary` is only for an explicitly reviewed package and does not prove that binary metadata or pixels are safe.

If project-specific organization, brand, person, product, meeting, location, or internal-system terms must be denied, scan them with trusted tooling outside the release candidate. Candidate code must not receive, mount, read, log, or learn the private rule file, its path, or its contents.

Automated scanning is necessary but not sufficient. Public release still requires the owner's intellectual-property and information-security approval.
