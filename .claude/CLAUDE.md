# Rules for working on this plugin

## Keep the guides up to date

After any change in `plugins/compendium/skills/`, in the same branch and without being asked:

1. Reread the guides against the change: `docs/guide.en.md` and `docs/guide.fr.md`, plus `docs/salesforce.en.md` and `docs/salesforce.fr.md` when it touches the Salesforce pack. Correct what is no longer true: command, question, option label, folder, check, limit, example. Write the same content in both languages.
2. Operation added, renamed or removed: also update the table of `README.md`.
3. Run `node tools/guide-check.mjs --update`. It records that the guides were reread: never run it before step 1, even when nothing had to change.

Write in the guides only what the files of the plugin say, or what was tested. The check runs on every pull request.

## Publish

- `main` is protected: one branch and one pull request per change.
- A change in `plugins/compendium/` needs a new `version` in `plugins/compendium/.claude-plugin/plugin.json`. Otherwise installed copies do not receive it.
- The repository is public: no personal path, email or secret in a published file.
