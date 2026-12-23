FROM python:3.14-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1

# Install the exact dependency versions from uv.lock
RUN pip install --no-cache-dir uv==0.14.0
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-cache

# Copy only the files needed at runtime
COPY app.py ./
COPY static ./static

EXPOSE 8000

# The platform injects AI_BUILDER_TOKEN and PORT at runtime
CMD sh -c "/app/.venv/bin/uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}"
