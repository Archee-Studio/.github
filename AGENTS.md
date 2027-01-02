# .github

What every Archee repository shares, and the page people see at [github.com/Archee-Studio](https://github.com/Archee-Studio).

We build the agents that build the machines that build the world, so that more people get to build and more places get the pump. Its part: the first page a stranger reads.

| Path | Holds |
| --- | --- |
| `README.md` | what this repository is |
| `LICENSE` | Apache-2.0 license |
| `NOTICE` | copyright and license notice |
| `VERSION` | repository version |
| `CONTRIBUTING.md` | how to report breaks and how checks run |
| `profile` | the front page and its banner |
| `.github/ISSUE_TEMPLATE` | the issue forms for every repository without its own |
| `.github/scripts/check.ts` | shared repository checker driven by `.github/repo.toml` |
| `.github/workflows/base-check.yml` | reusable check workflow for fast-merge CI |
| `.github/workflows/tap-update.yml` | reusable release sync workflow for `homebrew-tap` and `scoop-bucket` |
| `SECURITY.md` | how to report a vulnerability, for every repository without its own |

- A repository appears on the front page once it is public. Its line there is its GitHub description, word for word.
- In every public repository a pull request from one of us starts no runs, and everything runs after the merge. A pull request runs checks only from a fork, with the `run-ci` label, or via `workflow_dispatch`. External forks wait until one of us starts their checks: Settings, Actions, "Require approval for all external contributors".
- Commits and pull request titles read `type(scope): what changed`.
- Commits, pull requests and issues credit people only.

## Around it

| Repository | How it connects |
| --- | --- |
| [archee-studio](https://github.com/Archee-Studio/archee-studio) | the app |
| [arc](https://github.com/Archee-Studio/arc) | the language machines are written in |
| [cadaver](https://github.com/Archee-Studio/cadaver) | the drawing engine |
| [gearbox](https://github.com/Archee-Studio/gearbox) | a real gearbox, with every sum |
| [w16-engine](https://github.com/Archee-Studio/w16-engine) | a W16 engine, with every check |
| [linesman](https://github.com/Archee-Studio/linesman) | the benchmark |
| [anything](https://github.com/Archee-Studio/anything) | GitHub for mechanical engineers |
| [rollout](https://github.com/Archee-Studio/rollout) | the launch videos, and the guide we launch with |
| [anticook](https://github.com/Archee-Studio/anticook) | starts our agents on the account that would waste the most |
| [homebrew-tap](https://github.com/Archee-Studio/homebrew-tap) | installs our tools on Mac and Linux |
| [scoop-bucket](https://github.com/Archee-Studio/scoop-bucket) | installs our tools on Windows |
