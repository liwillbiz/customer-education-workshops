## What changed

<!-- One line per commit. Name the files. -->

## Plan and finding IDs

<!-- Link the plan in `ledgerly/.cursor/plans/` and the finding IDs this PR closes (for example F1, W2, W3). If there is no plan, say why. -->

## Checks I ran

<!-- Run each command now and paste what you observed. Do not copy numbers from another PR. -->

- [ ] `npm test`: ___ passed / ___ failed (failing file: ___)
- [ ] `npm run test:a11y`: failing files: ___ (list any that are not on `main`)
- [ ] `npx tsc --noEmit`: errors that are not on `main`: ___
- [ ] `npm run lint`: ___

## Human checks (cannot be automated)

Tick only what you did by hand. Leave a box empty if you did not.

- [ ] **Screen reader:** each changed control is announced with the name the PR says. Controls hidden from the tab order are still named where they stay visible.
- [ ] **Mouse:** every control that left the tab order still works and still looks the same.
- [ ] **Keyboard, in a browser:** Tab through the changed page and confirm the order and a visible focus ring. Press Escape where this PR changes it.
- [ ] **Invoice view:** the invoice list, invoice detail page, and their cards show the same copy, labels, colors, and layout as `main`, except for changes someone named exactly. Name them here: ___
- [ ] **Presenting PR:** if this PR is part of a demo or runbook, the title starts with `[demo-delete-me]` and the branch starts with `demo/delete-me-`.
