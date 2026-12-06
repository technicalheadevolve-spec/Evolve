# Git workflow

## Branches

| Branch           | Purpose                                                         |
| ---------------- | --------------------------------------------------------------- |
| `main`           | Production. Every push deploys to evolve-hue.me. **Protected.** |
| `feat/<name>`    | New feature or page                                             |
| `fix/<name>`     | Bug fix                                                         |
| `content/<name>` | New or updated content                                          |
| `docs/<name>`    | Documentation                                                   |
| `chore/<name>`   | Tooling, dependencies, CI                                       |

Always branch from an up-to-date `main`:

```bash
git switch main
git pull
git switch -c feat/events-filter
```

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org). A git hook (commitlint) rejects
commits that don't follow the format.

```
<type>(<optional scope>): <short summary in the imperative>
```

| Type       | When                                       |
| ---------- | ------------------------------------------ |
| `feat`     | A new feature                              |
| `fix`      | A bug fix                                  |
| `docs`     | Documentation or content-only changes      |
| `style`    | Formatting, no logic change                |
| `refactor` | Code change that is not a fix or a feature |
| `chore`    | Tooling, dependencies                      |
| `ci`       | GitHub Actions                             |

Suggested scopes: `ui`, `content`, `i18n`, `events`, `blog`, `projects`, `team`, `tracks`, `brand`, `deps`, `ci`, `docs`.

Examples:

```
feat(events): add filter by track
fix(ui): flip arrow icons in RTL
docs(events): add CTF night March 2027
chore(deps): bump next to 16.6
```

## Pull requests

1. Push your branch and open a PR against `main`.
2. Fill in the template, including screenshots in **English and Arabic** for visual changes.
3. CI runs lint, typecheck, format check and build. All must pass.
4. A code owner reviews (see `.github/CODEOWNERS`). Address comments with new commits.
5. A maintainer merges with **Squash and merge**, so `main` has one clean commit per PR.

## Repository settings (for admins)

Set these once on GitHub:

**Settings → Branches → Add branch ruleset for `main`**

- Require a pull request before merging, with 1 approval
- Require review from Code Owners
- Dismiss stale approvals when new commits are pushed
- Require status checks to pass: `Lint, typecheck & build`
- Require branches to be up to date before merging
- Block force pushes and deletions

**Settings → General → Pull Requests**

- Allow squash merging only, and default to the PR title
- Automatically delete head branches

**Settings → Pages**

- Source: **GitHub Actions**. The site is then live at
  `https://technicalheadevolve-spec.github.io/Evolve/`.
- To serve it on `evolve-hue.me` instead: first remove the custom domain from the old site's
  repository (a domain can only belong to one Pages site), then set **Custom domain** to
  `evolve-hue.me` here and tick **Enforce HTTPS**. Re-run the **Deploy to GitHub Pages** workflow
  afterwards: it reads the domain from GitHub and builds without the `/Evolve` prefix.
- DNS at the domain registrar: `A` records for `@` to GitHub Pages IPs
  (185.199.108.153, 185.199.109.153, 185.199.110.153, 185.199.111.153) and a `CNAME` for `www` to
  `technicalheadevolve-spec.github.io`

**Settings → Code security**

- Enable Dependabot alerts and security updates
- Enable private vulnerability reporting

**Settings → Collaborators**: invite the members who maintain the site. `.github/CODEOWNERS`
currently makes `@technicalheadevolve-spec` the reviewer for everything; if EVOLVE moves to a GitHub
organization later, switch it to one team per committee.

**Issues → Labels**: create the labels listed in `.github/labels.yml`.
