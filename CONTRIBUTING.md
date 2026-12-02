# Contributing to Dio

Thank you for considering a contribution. Start with a GitHub issue for significant changes; small fixes may be submitted directly.

## Development

Fork the repository, clone your fork and create a focused branch. Run `npm ci` and `npm run dev` with a current Node.js LTS version.

Before submitting a pull request, run:

```bash
npm run test
npm run lint
npm run build
```

Add or update tests for changed task, date, persistence or note behavior. Verify keyboard navigation, small screens and both themes when changing the UI. Preserve existing local data and document any storage-format changes.

## Useful contributions

Accessibility, note editing edge cases, date handling, local data recovery, responsive behavior and documentation are good starting points. Describe the problem and solution, include reproduction steps or screenshots when relevant, and keep unrelated changes out of the PR.

Never include real personal notes, credentials or environment files. Report suspected security issues privately using the repository's security reporting option if enabled, not in a public issue. Submit only material you have permission to contribute. Original code contributions are offered under the repository's MIT license.

Please be respectful and constructive during review.
