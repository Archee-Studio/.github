# Contributing

**Don't send us code, send us what broke.** Agents write code faster than anyone can check it. A machine or drawing that fails is the thing only you have.

| Repository | The most useful thing to send |
| --- | --- |
| [cadaver](https://github.com/Archee-Studio/cadaver) | a drawing that opens wrong, that you are allowed to share |
| [arc](https://github.com/Archee-Studio/arc) | a machine description that fails to check, build or plot |
| [linesman](https://github.com/Archee-Studio/linesman) | a bad drawing that scores well |
| [gearbox](https://github.com/Archee-Studio/gearbox) | a sum that is wrong |
| [w16-engine](https://github.com/Archee-Studio/w16-engine) | a check or dimension that is wrong |
| [archee-studio](https://github.com/Archee-Studio/archee-studio) | what you asked for, and what you got |
| [rollout](https://github.com/Archee-Studio/rollout) | a frame that is ugly, or a claim that isn't true |

- A small fix for a clear bug is welcome when it shows the bug. A feature starts as an issue.
- Every accepted break becomes a permanent test, with the finder's name if they want it.
- Say how you checked it. "Tests pass" is not an answer.
- Commits and pull request titles read `type(scope): what changed`.
- Commits, pull requests and issues credit people only.
- We answer every report.
- The code is free to fork. The name and the logo are not, so a fork needs its own.

## Checks and merging

Maintainers merge directly without blocking pull request checks. Checks run:

- after merge, on `push` to `main` (superseded commits are skipped)
- on demand, via `workflow_dispatch` or the `run-ci` pull request label
- on pull requests from external forks, once a maintainer approves the run under Settings, Actions, "Require approval for all external contributors"

Caller workflow snippet:

```yaml
name: check
on:
  push:
    branches: [main]
  pull_request:
  workflow_dispatch:
permissions:
  contents: read
concurrency:
  group: check-${{ github.ref }}
  cancel-in-progress: true
jobs:
  check:
    if: github.event_name != 'pull_request' || github.event.pull_request.head.repo.full_name != github.repository || contains(github.event.pull_request.labels.*.name, 'run-ci')
    uses: Archee-Studio/.github/.github/workflows/base-check.yml@main
    with:
      run_shared_check: true
      cmd: just check
```
