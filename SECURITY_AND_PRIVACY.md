# SECURITY_AND_PRIVACY.md

See full policy in [docs/privacy/PRIVACY_POLICY.md](docs/privacy/PRIVACY_POLICY.md) and [docs/research/08-privacy-and-data-flow.md](docs/research/08-privacy-and-data-flow.md).

- Zero student database (no Supabase, Firebase, PostgreSQL, MySQL, MongoDB).
- Zero mandatory registration or login.
- Local profile (`displayName`, `institution`, `course`, `defaultSubject`) stays on device and can be edited or cleared anytime.
- FLOW Studio, all 18 PDF Tools, and Notebook Cover Designer process PDFs locally on device with zero uploads.
- Print Studio clearly separates external fulfilment handoff behind explicit consent.
- Routine web hosting HTTP logs (e.g., Vercel) are transparently disclosed rather than falsely claiming zero network metadata.
- Security headers enabled in `apps/web/next.config.mjs`.
