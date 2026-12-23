FROM python:3.14-slim

WORKDIR /app
ENV PYTHONUNBUFFERED=1

# 按 uv.lock 安装固定版本的依赖
RUN pip install --no-cache-dir uv==0.14.0
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-cache

# 只复制运行需要的文件
COPY app.py ./
COPY static ./static

EXPOSE 8000

# AI_BUILDER_TOKEN 和 PORT 由部署平台在运行时注入
CMD sh -c "/app/.venv/bin/uvicorn app:app --host 0.0.0.0 --port ${PORT:-8000}"
