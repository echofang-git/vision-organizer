# AI 视觉看图管家

上传图片，返回类别、核心文字摘要、结构化标签和文件重命名建议。

## 本地运行

```bash
cp .env.example .env   # 首次使用：填入 AI_BUILDER_TOKEN
uv run app.py          # 打开 http://127.0.0.1:8010
```

图片由后端发给 AI Builders 接口的 `gemini-3.8-flash` 识别，密钥只在后端读取。

## 云端部署

仓库包含 `Dockerfile`，监听平台注入的 `PORT`（默认 8000）。`AI_BUILDER_TOKEN` 由 AI Builders 平台自动注入，不要写进仓库。

公开网址的每次识别都会消耗部署者的额度，所以默认每小时最多识别 60 次，可用环境变量 `MAX_CALLS_PER_HOUR` 调整。
