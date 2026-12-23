# AI Photo Steward

Upload an image to get its category, a summary of its text, structured tags and a suggested file name.

Live site: https://vision-organizer.ai-builders.space

## Run locally

```bash
cp .env.example .env   # first time only: fill in AI_BUILDER_TOKEN
uv run app.py          # open http://127.0.0.1:8010
```

The backend sends images to `gemini-3.8-flash` through the AI Builders API. The API key is read only on the backend.

## Deploy

The repository includes a `Dockerfile` that listens on the `PORT` provided by the platform (8000 by default). The AI Builders platform injects `AI_BUILDER_TOKEN` automatically; do not put it in the repository.

Every analysis on the public site uses the deployer's quota, so the app allows at most 60 analyses per hour by default. Set the `MAX_CALLS_PER_HOUR` environment variable to change this.
