# strike

Delete from the wiki for real. git is the undo, so strike runs only on a wiki under git with the targets committed.

## 1. Guard

1. `git -C "ROOT" rev-parse --is-inside-work-tree`. Not a repository: stop and say the user has to run `git init` and make a first commit in `ROOT`.
2. Once the targets are known (step 2): `git -C "ROOT" status --porcelain -- <target files>`. Any output: stop and say those files have uncommitted changes; the user commits them first.

## 2. Targets

| Request | Targets |
| --- | --- |
| `strike <page name>` | that page (several names allowed) |
| `strike source <raw file name>` | the summary page whose `origin` is that file |
| `strike all` | every page in the kind folders of `wiki/` |

No target given: ask which, with the three forms as options.

## 3. Impact

`CLI impact --root "ROOT" --target <page name | source:raw/<file> | all>` prints JSON:

- `delete`: the files to delete (several page names: run it once per name);
- `citing`: the pages whose links to the targets will become plain text;
- `left_without_source`: for a source, the pages that cite only its summary page;
- `raw_kept`: for a source, the raw file that stays in `raw/`.

## 4. Confirm

One AskUserQuestion stating: the files deleted, the pages whose links become plain text, for a source the pages left with no source and the fact that `raw/<file>` stays (Claude never touches `raw/`, so the next digest reads it again unless the user deletes it), and the undo command `git -C "ROOT" restore -- wiki/`. Options: delete, cancel.

## 5. Delete

1. For a source with pages in `left_without_source`: one AskUserQuestion, multiSelect, listing them; the ones picked join the files to delete, the others stay and are reported as `unsourced-page`.
2. Delete the files (`rm` in bash, `Remove-Item` in PowerShell).
3. `CLI unlink --root "ROOT" --name <page> [--name <page> ...]` with every deleted page: links to them become plain text.
4. For `all`: also rewrite `overview.md` and `disputes.md` from `SKILL_DIR/templates/<lang>/` with today's date. `CLAUDE.md`, `log.md` and `raw/` stay.
5. `CLI index --root "ROOT"`, `CLI check --root "ROOT"`, repair `broken` findings.
6. Log `## [YYYY-MM-DD] strike | <target>` with the files deleted.

## 6. Report

```
Deleted: <files>
Links turned to text in: <pages>
Still in raw/ (delete it yourself, or digest reads it again): <file>   (source strikes only)
Undo: git -C "ROOT" restore -- wiki/
Suggested commit: strike: <target>
```
