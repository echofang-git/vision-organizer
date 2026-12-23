# AI Photo Steward: key rules

These rules apply to the whole repository. The application code is in the repository root: backend in `app.py`, frontend in `static/`.

## API key

- Never put the key in the web frontend. It must not appear in any file under `static/` or in any API response. The browser calls only this app's `/api/analyze`.
- The backend makes all model requests and reads the key only from the `AI_BUILDER_TOKEN` environment variable. Do not hard-code it or write it to logs.
- Keep the local key in `.env`. `.env.example` contains only a placeholder.

## Public repository

- This repository is public. Never commit `.env`, a `.mcp.json` that contains credentials, or private images (including test images). They are listed in `.gitignore`; do not bypass it with `git add -f`.
- Before pushing, check the tracked files and the full commit history, not just the current files:

  ```bash
  git ls-files
  git log --all --name-only --format= | sort -u
  ```

- If a key ever enters the commit history, deleting the file is not enough: replace the key immediately, then clean up the history.

## Deployment

- Follow the ai-builders-coach specification for deployment details. Before deploying, check the latest requirements with its `get_deployment_guide` tool. If they differ from this file, the specification wins, but the API key and public repository rules above always apply.
- The platform injects `AI_BUILDER_TOKEN` at runtime. Do not put it in the `Dockerfile`, the repository or the `env_vars` of a deployment request.
