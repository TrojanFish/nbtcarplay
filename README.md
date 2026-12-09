# 宝马原厂 NBT 主机有线 CarPlay / Android Auto 完整中文教程

在线访问地址（启用 GitHub Pages 后生效）：  
👉 **https://trojanfish.github.io/nbtcarplay/**

本仓库采用 **混合实时增量更新 + 双平台静态托管架构**：
1. **GitHub Actions 定时增量归档**：每 2 小时自动检查 `valinet/nbt-android-auto`、`JayJay3071/nbt-android-auto` 与 `Kammelleon/NBT-CarPlay` 的最新 Release，仅增量追加新增版本至 `data/releases-data.js`，不覆盖已精校的中文历史日志，并自动触发 GitHub Pages 与 Cloudflare 同步部署。
2. **前端手动实时检测**：网页内置「检查 GitHub 实时更新」按钮（带 15 分钟 `localStorage` 缓存防限流），发现未归档新版本时即时置顶展示并提供安装包下载直链。
3. **纯净静态发布**：已内置 `wrangler.jsonc`、`.assetsignore` 与 `_site` 打包过滤，GitHub Pages 与 Cloudflare Workers 均仅对外发布 `index.html` 与 `data/`，不暴露后台脚本和配置。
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
├── wrangler.jsonc                    # Cloudflare Workers 静态资源配置（跳过自动探测）
├── .assetsignore                     # Cloudflare 部署忽略规则（不暴露脚本与配置）
├── .nojekyll                         # 禁用 Jekyll，确保静态资源原样发布
├── .github/
│   └── workflows/
│       └── auto-update.yml           # Node 24 定时增量同步 + 自动提交 + GitHub Pages 部署
└── README.md
```

---

## 快速推送并覆盖更新到 `TrojanFish/nbtcarplay`

```bash
git clone https://github.com/TrojanFish/nbtcarplay.git
cd nbtcarplay
# 将压缩包内所有文件（含 .github/、.assetsignore、.nojekyll、wrangler.jsonc）解压覆盖到当前目录
git add -A
git commit -m "chore: 升级 Node 24 Actions 并补充 Cloudflare 静态资源配置"
git branch -M main
git push -u origin main
```

---

## 平台部署配置（只需操作一次）

### 1. GitHub Pages 配置
1. **确认仓库为 Public**：`Settings → General → Danger Zone` 确保可见性为 `Public`（免费账号不支持私有仓库启用 Pages）。
2. **开启 Actions 写入权限**：`Settings → Actions → General → Workflow permissions`，勾选 **Read and write permissions** 并保存。
3. **开启 Pages（Actions 模式）**：`Settings → Pages → Build and deployment → Source`，选择 **GitHub Actions**。工作流只负责构建和部署，不会尝试通过 `GITHUB_TOKEN` 修改仓库 Pages 设置；若未选择此 Source，部署步骤会因 Pages 尚未启用而失败。

### 2. Cloudflare Workers / Pages 配置（可选，国内访问更快）
* **Cloudflare Workers（静态资源模式）**：直接关联 `TrojanFish/nbtcarplay` 仓库，默认部署命令 `npx wrangler deploy` 会自动读取 `wrangler.jsonc` 和 `.assetsignore`，跳过交互探测直接发布。
* **传统 Cloudflare Pages**：构建命令留空，输出目录填 `.`，框架预设选 `None`。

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
