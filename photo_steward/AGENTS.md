# AI 视觉看图管家：关键约定

适用于整个仓库。应用代码在仓库根目录：后端 `app.py`，前端 `static/`。

## 密钥

- 网页前端不放密钥。`static/` 里的文件和接口返回内容都不能出现密钥，浏览器只调用本应用的 `/api/analyze`。
- 所有模型请求由后端发出，密钥只从环境变量 `AI_BUILDER_TOKEN` 读取，不写死在代码里，也不写进日志。
- 本地密钥放在 `.env`；`.env.example` 只放占位符。

## 公开仓库

- 仓库是公开的，不能提交 `.env`、含凭证的 `.mcp.json` 和私人图片（包括测试图片）。这些已写进 `.gitignore`，不要用 `git add -f` 绕过。
- 推送前检查已跟踪文件和全部提交历史，不只看当前文件：

  ```bash
  git ls-files
  git log --all --name-only --format= | sort -u
  ```

- 密钥一旦进入提交历史，删除文件并不够：立即更换密钥，再清理历史。

## 部署

- 部署细节遵循 ai-builders-coach 规范，部署前用它的 `get_deployment_guide` 查看最新要求，与本文件不一致时以规范为准；但上面的密钥和公开仓库约定始终有效。
- `AI_BUILDER_TOKEN` 由平台在运行时注入，不要写进 `Dockerfile`、仓库或部署请求的 `env_vars`。
