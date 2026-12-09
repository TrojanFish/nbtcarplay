# 宝马原厂 NBT 主机有线 CarPlay / Android Auto 完整中文教程

在线访问地址（启用 GitHub Pages 后生效）：  
👉 **https://trojanfish.github.io/nbtcarplay/**

本仓库采用 **混合实时增量更新架构**：
1. **GitHub Actions 定时增量归档**：每 2 小时自动检查 `valinet/nbt-android-auto`、`JayJay3071/nbt-android-auto` 与 `Kammelleon/NBT-CarPlay` 的最新 Release，仅增量追加新增版本至 `data/releases-data.js`，不覆盖已精校的中文历史日志，并自动触发 GitHub Pages 部署。
2. **前端手动实时检测**：网页内置「检查 GitHub 实时更新」按钮（带 15 分钟 `localStorage` 缓存防限流），发现未归档新版本时即时置顶展示并提供安装包下载直链。
3. **完全支持离线查阅与 PDF 打印**：数据文件采用 `<script src="data/releases-data.js">` 加载，下载后直接双击 `index.html` 即可在离线环境打开，按 `Ctrl+P` / `Cmd+P` 可导出带完整分节标题的随车 PDF。

---

## 目录结构

```text
nbtcarplay/
├── index.html                        # 教程主页面（含实时检测按钮与打印优化）
├── .nojekyll                         # 禁用 Jekyll，确保静态资源原样发布
├── data/
│   └── releases-data.js              # 增量版本数据库（自动维护，保留精校历史）
├── scripts/
│   └── sync_releases.py              # 零依赖 Python 增量同步脚本（支持可选 AI 翻译）
├── .github/
│   └── workflows/
│       └── auto-update.yml           # 定时增量同步 + 自动提交 + GitHub Pages 部署
└── README.md
```

---

## 快速推送并部署到 `TrojanFish/nbtcarplay`

### 1. 解压并推送到 GitHub

在本地终端执行（如果仓库当前为空）：

```bash
git clone https://github.com/TrojanFish/nbtcarplay.git
cd nbtcarplay
# 将压缩包内所有文件（含隐藏的 .github 和 .nojekyll）解压到当前目录
git add .
git commit -m "feat: 初始化宝马原厂 NBT CarPlay 教程与自动增量部署"
git branch -M main
git push -u origin main
```

### 2. 在 GitHub 仓库开启两项配置（只需操作一次）

1. **开启 Actions 写入权限**：进入 `Settings → Actions → General → Workflow permissions`，勾选 **Read and write permissions** 并点击 Save。
2. **开启 GitHub Pages（Actions 模式）**：进入 `Settings → Pages → Build and deployment → Source`，选择 **GitHub Actions**。

完成配置后，进入仓库 **Actions** 页面可以看到 `Incremental Sync & Deploy GitHub Pages` 正在运行（也可以手动点击 **Run workflow** 立即触发一次增量同步和部署）。约 1 分钟后即可通过以下地址访问：

`https://trojanfish.github.io/nbtcarplay/`

---

## 可选进阶配置：开启新版本日志自动 AI 翻译

默认情况下，Actions 抓到上游英文新版本日志后会按「新增 / 修复 / 变更」自动分类展示原文。  
如果你希望以后每次上游发新版时自动翻译提炼成中文入库，只需在 `Settings → Secrets and variables → Actions → New repository secret` 中添加以下 Secret：

| Secret 名称 | 是否必填 | 说明 |
| :--- | :--- | :--- |
| `LLM_API_KEY` | 必填（启用翻译时） | 任意兼容 OpenAI 接口格式的大模型 API Key |
| `LLM_BASE_URL` | 选填 | 接口地址（默认 `https://api.openai.com/v1`，可填 DeepSeek / OpenRouter 等兼容地址） |
| `LLM_MODEL` | 选填 | 模型名称（默认 `gpt-4o-mini`） |

---

## 免责与开源协议

上游项目发行包采用 **PolyForm Noncommercial 1.0.0**（及部分 GPLv3）许可，仅限个人免费学习与非商业使用，严禁任何形式的商业倒卖或有偿代刷打包。刷机存在风险，请务必核对主机型号（NEXT 地图）并保持供电稳定。
