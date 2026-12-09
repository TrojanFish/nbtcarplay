# 宝马原厂 NBT 主机有线 CarPlay / Android Auto 完整中文教程

在线访问地址：**https://nbtcarplay.208188.xyz/**

本项目采用 **实时增量更新 + GitHub Pages / Cloudflare Workers 双平台静态托管架构**：
1. **GitHub Actions 定时增量归档**：每 2 小时自动检查 `valinet/nbt-android-auto` 与 `JayJay3071/nbt-android-auto` 的最新 Release，仅增量追加新增版本至 `data/releases-data.js`，不覆盖已精校的中文历史日志，并自动部署到 GitHub Pages。
2. **前端实时检测与自动刷新**：页面先恢复上次查询结果；15 分钟缓存过期后会自动重新查询 GitHub。按钮可随时强制拉取，发现未归档的新版本时即时置顶展示并提供安装包下载。
3. **Cloudflare 下载中转**：Worker 对指定 GitHub Release 路径进行流式转发；网站也镜像提供用户提交的 HU Tool 压缩包，保留来源和安全提示。
4. **静态网站资源**：包含夜间车内背景、教程截图、`data/` 版本数据。GitHub Pages 工作流将网页及 `assets/` 一并发布；Cloudflare Workers 用 Wrangler 静态资源规则排除后台脚本和配置。
5. **离线查阅与简繁切换**：数据文件采用 `<script src="data/releases-data.js">` 加载；下载完整站点文件后，可离线打开页面，并支持一键切换简体 / 繁体中文显示。

---

## 目录结构

```text
nbtcarplay/
├── index.html                        # 教程主页面（支持离线浏览与独立资源引用）
├── server.js                         # 本地 Express 静态服务与下载中转入口
├── package.json                      # 本地开发、校验与测试脚本配置
├── src/
│   └── index.js                      # Cloudflare Worker（静态资源路由与下载中转）
├── assets/
│   ├── styles.css                    # 模块化样式表（主题变量与响应式布局）
│   ├── zh-convert.js                 # 零依赖离线简体 / 繁体中文切换引擎
│   ├── app.js                        # 模块化前端交互（版本筛选、向导、搜索快捷键）
│   ├── nbt-night-interior.webp        # 网站背景
│   ├── hutool/                        # 教程截图
│   └── downloads/                     # HU Tool 网络收集压缩包
├── data/
│   └── releases-data.js              # 增量版本数据库（自动维护，保留精校历史）
├── scripts/
│   ├── sync_releases.py              # 零依赖 Python 增量同步脚本（支持可选 AI 翻译）
│   └── test_app.mjs                  # 自动化回归测试（页面引用、数据校验与路由检查）
├── .github/
│   └── workflows/
│       └── auto-update.yml           # 定时增量同步 + 自动测试 + GitHub Pages 部署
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

在 Cloudflare Dashboard 的 **Workers & Pages → Create application → Workers → Import a repository** 中连接本仓库，生产分支选择 `main`，部署命令使用 `npx wrangler deploy`。仓库内的 `wrangler.jsonc` 将 `/download/*` 路由交给 Worker，其余请求由静态资源绑定提供；`.assetsignore` 排除后台脚本和配置。生产 Worker 已绑定自定义域名 `nbtcarplay.208188.xyz`。Release 中转仅允许本项目配置的上游仓库与文件格式，页面全部安装包与补丁链接统一走中转下载（离线打开页面时自动指向该中转域名）。

Cloudflare Workers Builds 与 GitHub Actions 是独立的部署流程：GitHub Actions 负责版本数据归档和 GitHub Pages；Cloudflare Builds 负责自定义域名上的 Worker 与静态资源部署。不要把 Cloudflare API Token 写进仓库文件。

HU Tool 页面提供的 `HUTOOL2-PRE-network-archive.7z` 来自网络论坛流传版本，压缩包内部标注为 **PRIVATE BETA PRE-RELEASE**。它不是宝马或本项目官方发布，程序未签名且未经独立安全审计；下载链接、解压密码和适用范围见网站第 3 节。页面描述的 HU Tool NBT-SSH 补丁先开放 31 端口；社区个案报告了额外设置后启用 22 端口，不能据此保证所有固件都相同。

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

上游项目发行包采用 **PolyForm Noncommercial 1.0.0**（及部分 GPLv3）许可，仅限个人免费学习与非商业使用，严禁任何形式的商业倒卖或有偿代刷打包。网站镜像的 HU Tool 压缩包是第三方网络流传版本，来源与许可由上游发布者负责；刷机前请核对主机型号、固件和供电条件。
