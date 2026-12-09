# 宝马原厂 NBT 主机有线 CarPlay / Android Auto 完整中文教程

在线访问地址：**https://nbtcarplay.376521124.workers.dev/**

本仓库采用 **实时增量更新 + GitHub Pages / Cloudflare Workers 双平台静态托管架构**：
1. **GitHub Actions 定时增量归档**：每 2 小时自动检查 `valinet/nbt-android-auto`、`JayJay3071/nbt-android-auto` 与 `Kammelleon/NBT-CarPlay` 的最新 Release，仅增量追加新增版本至 `data/releases-data.js`，不覆盖已精校的中文历史日志，并自动部署到 GitHub Pages。
2. **前端手动实时检测**：网页内置「检查 GitHub 实时更新」按钮（带 15 分钟 `localStorage` 缓存防限流），发现未归档新版本时即时置顶展示并提供安装包下载直链。
3. **纯净静态发布**：GitHub Pages 工作流将 `index.html`、`data/` 与 `.nojekyll` 暂存到 `_site`；Cloudflare Workers 使用 Wrangler 静态资源忽略规则，只发布网页与版本数据，不暴露后台脚本和配置。
4. **完全支持离线查阅与 PDF 打印**：数据文件采用 `<script src="data/releases-data.js">` 加载，下载后直接双击 `index.html` 即可在离线环境打开，按 `Ctrl+P` / `Cmd+P` 可导出带完整分节标题的随车 PDF。

---

## 目录结构

```text
nbtcarplay/
├── index.html                        # 教程主页面（含实时检测按钮与打印优化）
├── data/
│   └── releases-data.js              # 增量版本数据库（自动维护，保留精校历史）
├── scripts/
│   └── sync_releases.py              # 零依赖 Python 增量同步脚本（支持可选 AI 翻译）
├── .github/
│   └── workflows/
│       └── auto-update.yml           # 定时增量同步 + 自动提交 + GitHub Pages 部署
├── wrangler.jsonc                    # Cloudflare Workers 静态资源配置
├── .assetsignore                     # Cloudflare Workers 发布过滤规则
├── .nojekyll                         # 禁用 Jekyll，确保静态资源原样发布
└── README.md
```

---

## 快速推送并覆盖更新到 `TrojanFish/nbtcarplay`

```bash
git clone https://github.com/TrojanFish/nbtcarplay.git
cd nbtcarplay
# 将压缩包内所有文件（含 .github/ 与 .nojekyll）解压覆盖到当前目录
git add -A
git commit -m "chore: 更新教程与自动版本同步"
git branch -M main
git push -u origin main
```

---

## Cloudflare Workers 配置

在 Cloudflare Dashboard 的 **Workers & Pages → Create application → Workers → Import a repository** 中连接 `TrojanFish/nbtcarplay`，生产分支选择 `main`，部署命令使用 `npx wrangler deploy`。仓库内的 `wrangler.jsonc` 会把静态资源设为站点文件，并只将 `/download/*` 路由交给 Worker；`.assetsignore` 会排除后台脚本和配置。为 Worker 绑定自定义域名后，页面的 GitHub Release 安装包会经由该域名中转下载，同时保留 GitHub 原始下载链接作为备用。

Cloudflare Workers Builds 与 GitHub Actions 是独立的部署流程：GitHub Actions 负责 GitHub Pages 与版本数据归档；Cloudflare 连接仓库后负责更新 `workers.dev`。不需要在 GitHub Secrets 中保存 Cloudflare API Token。

---

## 可选进阶配置：开启新版本日志自动 AI 翻译

在 `Settings → Secrets and variables → Actions → New repository secret` 中添加以下 Secret 后，新增上游英文版本将自动翻译为中文入库：

| Secret 名称 | 是否必填 | 说明 |
| :--- | :--- | :--- |
| `LLM_API_KEY` | 必填（启用翻译时） | 任意兼容 OpenAI 接口格式的大模型 API Key |
| `LLM_BASE_URL` | 选填 | 接口地址（默认 `https://api.openai.com/v1`，可填 DeepSeek / OpenRouter 等兼容地址） |
| `LLM_MODEL` | 选填 | 模型名称（默认 `gpt-4o-mini`） |

---

## 免责与开源协议

上游项目发行包采用 **PolyForm Noncommercial 1.0.0**（及部分 GPLv3）许可，仅限个人免费学习与非商业使用，严禁任何形式的商业倒卖或有偿代刷打包。刷机存在风险，请务必核对主机型号（NEXT 地图）并保持供电稳定。
