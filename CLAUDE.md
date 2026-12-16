# Animal Park

## Language

- Everything in the code is written in English: identifiers, comments, commit messages, the README and other developer docs.
- Only the texts that children see in the app are in German or Swedish. Keep them in translation files, not inline in the code.

## Workflow

- Verify changes with `npm test` and `npm run build`. For UI changes, also check the app in a browser.
- Before every commit, scan the staged files for secrets and personal data (passwords, tokens, keys, e-mail addresses).
- Ask the user before committing or pushing. Commit messages carry no co-author or attribution lines.
- A push to `main` deploys to GitHub Pages: https://benjaminchrist84.github.io/animal-park/

## Project knowledge

- Domain terms: `GLOSSARY.md`. Use these terms consistently.
- Architecture decisions: `docs/adr/`. Treat them as settled unless the user reopens them.
- What comes next: `docs/ROADMAP.md`.
