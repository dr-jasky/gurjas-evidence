# Evidence Lens public presentation

The route registry is the reviewed presentation delta over the governed build.
It does not replace the build's navigation, canonical metadata, schema
registry, forms, robots, sitemap, or tool scripts. Route keys must exactly match
the public build. The private review guide and preview-to-public contact
handoff are intentionally excluded.

Each entry records the SHA-256 of the pre-edition `<main>` and the line edits
against it. When a source page changes, render the governed composition first,
reconcile the affected route's visual structure with its new content, review
the resulting main diff, and update that route's digest and edit ranges. Do not
update the digest alone. An unreconciled input stops the build. The existing
core checker still validates the source-to-output main against the registered
composition.

Release verification: build and run `scripts/check_build.py`, run normal CI,
compare the rendered mobile and desktop routes, inspect all four service
prefills without submitting a message, and verify the exact deployed SHA.
Revert the single release PR if a production regression requires rollback.
