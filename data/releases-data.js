// Auto-managed incremental release database for BMW NBT CarPlay Guide.
// Hand-curated entries (curated: true) are preserved; new upstream releases are prepended automatically.
window.NBT_RELEASES_DATA = {
  "schemaVersion": 1,
  "lastSyncedAt": "2026-12-10T07:54:37+08:00",
  "baselineCutoffDate": "2026-12-08T00:00:00Z",
  "trackedRepos": [
    {
      "id": "valinet",
      "owner": "valinet",
      "repo": "nbt-android-auto",
      "label": "valinet 主线",
      "badgeClass": "valinet",
      "url": "https://github.com/valinet/nbt-android-auto"
    },
    {
      "id": "jayjay",
      "owner": "JayJay3071",
      "repo": "nbt-android-auto",
      "label": "JayJay3071",
      "badgeClass": "",
      "url": "https://github.com/JayJay3071/nbt-android-auto"
    }
  ],
  "releases": [
    {
      "id": "valinet:v2026.12.09.17-4355f6bc",
      "repoId": "valinet",
      "repoLabel": "valinet 主线",
      "tag": "v2026.12.09.17-4355f6bc",
      "publishedAt": "2026-12-09T18:13:30Z",
      "prerelease": false,
      "curated": false,
      "autoAdded": true,
      "extraTags": [
        "自动增量同步 · 手工译"
      ],
      "summary": "新增 6WA 仪表盘支持，修复挂倒挡重启",
      "url": "https://github.com/valinet/nbt-android-auto/releases/tag/v2026.12.09.17-4355f6bc",
      "assets": [
        {
          "name": "NBT-AndroidAuto-Installer-2026.12.09.17-4355f6bc-python.zip",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.09.17-4355f6bc/NBT-AndroidAuto-Installer-2026.12.09.17-4355f6bc-python.zip",
          "sizeMB": 2.31
        },
        {
          "name": "NBT-AndroidAuto-Installer-2026.12.09.17-4355f6bc.exe",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.09.17-4355f6bc/NBT-AndroidAuto-Installer-2026.12.09.17-4355f6bc.exe",
          "sizeMB": 17.78
        },
        {
          "name": "SHA256SUMS.txt",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.09.17-4355f6bc/SHA256SUMS.txt",
          "sizeMB": 0.0
        }
      ],
      "changes": [
        {
          "type": "new",
          "html": "<strong>新增 6WA 扩展仪表盘自动支持</strong>：<code>nbt_cluster</code> 新增对 6WA 扩展仪表盘的自动支持。"
        },
        {
          "type": "chg",
          "html": "<strong>音量弹窗仅在用户调音量时显示</strong>：音量弹窗只在用户主动调节音量时出现，忽略音源切换。"
        },
        {
          "type": "chg",
          "html": "<strong>旋钮日志加上开机时间戳</strong>：<code>nbt_knob</code> 在 <code>knob.log</code> 每行前加上单调递增的开机时间戳。"
        },
        {
          "type": "new",
          "html": "<strong>CarPlay 路线与车道指引上仪表盘 / HUD</strong>：CarPlay 路线指引与车道指引支持仪表盘 KOMBI / HUD（<code>5201 / 5202 / 5204</code>）。"
        },
        {
          "type": "chg",
          "html": "<strong>解码器改用单调时钟定时器并加强边界检查</strong>：解码器 / CarPlay 画面改用 <code>CLOCK_MONOTONIC</code> 重复定时器，并增加 Annex B 边界检查。"
        },
        {
          "type": "fix",
          "html": "<strong>修复挂倒挡时主机重启</strong>：修复挂入倒挡时主机重启的问题。"
        },
        {
          "type": "chg",
          "html": "<strong>有线 CarPlay 等待页改用通俗分阶段文字</strong>：有线 CarPlay 等待页按真实等待阶段、用通俗文字逐条显示。"
        },
        {
          "type": "new",
          "html": "<strong>CarPlay 旋钮倾斜可移动焦点</strong>：CarPlay 中旋钮倾斜操作可移动焦点。"
        },
        {
          "type": "chg",
          "html": "<strong>CarPlay 音频改按 44.1 kHz 直接混音</strong>：CarPlay 音频直接按输出端 <code>44.1 kHz</code> 混音，不再经过两次采样率转换。"
        }
      ]
    },
    {
      "id": "valinet:v2026.12.08.16-8b619f46",
      "repoId": "valinet",
      "repoLabel": "valinet 主线",
      "tag": "v2026.12.08.16-8b619f46",
      "publishedAt": "2026-12-08T23:49:45Z",
      "prerelease": false,
      "curated": true,
      "autoAdded": false,
      "extraTags": [
        "内置一键安装器"
      ],
      "summary": "默认回归 1280×480 点对点硬解、修复无线配对卡死与空闲 MOST 轮询",
      "url": "https://github.com/valinet/nbt-android-auto/releases/tag/v2026.12.08.16-8b619f46",
      "assets": [
        {
          "name": "NBT-AndroidAuto-Installer-2026.12.08.16-8b619f46-python.zip",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.08.16-8b619f46/NBT-AndroidAuto-Installer-2026.12.08.16-8b619f46-python.zip",
          "sizeMB": 2.3
        },
        {
          "name": "NBT-AndroidAuto-Installer-2026.12.08.16-8b619f46.exe",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.08.16-8b619f46/NBT-AndroidAuto-Installer-2026.12.08.16-8b619f46.exe",
          "sizeMB": 17.78
        },
        {
          "name": "SHA256SUMS.txt",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.08.16-8b619f46/SHA256SUMS.txt",
          "sizeMB": 0.0
        }
      ],
      "changes": [
        {
          "type": "chg",
          "html": "<strong>原地重配 H.264 硬解流 &amp; 默认回归原生 1280×480</strong>：<code>nbt_decoder</code> 支持直接原地重配硬件 H.264 视频流，CarPlay 默认回归原厂点对点 <code>1280×480</code> 分辨率。"
        },
        {
          "type": "fix",
          "html": "<strong>修复无线 CarPlay 配对卡死</strong>：修复 <code>SRP-6a</code> 前导零校验不匹配导致的认证失败，并消除无线配对失败后的界面卡死问题。"
        },
        {
          "type": "fix",
          "html": "<strong>清理退出与停止空闲总线轮询</strong>：在 <code>Plugin / nbt_knob</code> 的 <code>destroy()</code> 中完善安全退出流程，并停止空闲状态下的 MOST 总线轮询。"
        },
        {
          "type": "new",
          "html": "<strong>安装器支持手动指定槽位</strong>：<code>build_all --install</code> 新增 <code>--slot a|b</code> 参数，可按需直接写入 Slot A 或 Slot B。"
        }
      ]
    },
    {
      "id": "valinet:v2026.12.08.15-100c12bd",
      "repoId": "valinet",
      "repoLabel": "valinet 主线",
      "tag": "v2026.12.08.15-100c12bd",
      "publishedAt": "2026-12-08T15:00:00Z",
      "prerelease": false,
      "curated": true,
      "autoAdded": false,
      "extraTags": [
        "内置一键安装器"
      ],
      "summary": "里程碑大更：A/B 双槽位、U 盘免电脑救砖、回归多媒体菜单、音质与通话彻底修复",
      "url": "https://github.com/valinet/nbt-android-auto/releases/tag/v2026.12.08.15-100c12bd",
      "assets": [
        {
          "name": "NBT-AndroidAuto-Installer-2026.12.08.15-100c12bd-python.zip",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.08.15-100c12bd/NBT-AndroidAuto-Installer-2026.12.08.15-100c12bd-python.zip",
          "sizeMB": 2.3
        },
        {
          "name": "NBT-AndroidAuto-Installer-2026.12.08.15-100c12bd.exe",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.08.15-100c12bd/NBT-AndroidAuto-Installer-2026.12.08.15-100c12bd.exe",
          "sizeMB": 17.78
        },
        {
          "name": "SHA256SUMS.txt",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.08.15-100c12bd/SHA256SUMS.txt",
          "sizeMB": 0.0
        }
      ],
      "changes": [
        {
          "type": "new",
          "html": "<strong>A/B 双槽位加载器 &amp; U 盘一键禁用</strong>：在 <code>Settings → About</code> 查看双槽位版本并一键切换 <code>Slot A / B</code> 回滚；U 盘根目录放 <code>disable_aacp.txt</code> 即可免电脑停用；安装器自带 <strong>Reboot head unit</strong>（SSH <code>nbt_reset</code> 优先，ENET HSFZ 兜底）、命令安全拦截与 <code>--dry-run</code>，并修复槽位清理误判 <code>.</code>/<code>..</code> 的 Bug。"
        },
        {
          "type": "chg",
          "html": "<strong>入口回归「多媒体 → CarPlay / Android Auto」</strong>：通过在线娱乐（Online Entertainment）接管，不再占用 ConnectedDrive；新增任意界面<strong>长按 BACK</strong> 直接呼出/退回；F3 音源按需打开，<strong>原车 Music Collection 恢复正常播放</strong>。"
        },
        {
          "type": "new",
          "html": "<strong>-24..+24 dB 音频增益与专业响度控制</strong>：升级为 2-band LR2 响度最大化处理器，支持实时滑动预览；Android Auto 导航提示默认与音乐混音（可选静音）。"
        },
        {
          "type": "fix",
          "html": "<strong>彻底修复音画与通话顽疾</strong>：修复 CarPlay 铃声与通话重采样率倒置（<code>cp_tel.c</code>）；通过 RTP 重排缓冲与微淡入淡出<strong>消除切歌爆音</strong>；修复无线音频切歌/暂停卡顿与 TEARDOWN 后恢复顿挫；修复 iPhone 重新插拔中断 iPod 处理器问题。"
        },
        {
          "type": "new",
          "html": "<strong>CarPlay 夜间模式 &amp; 全面自定义设置</strong>：CarPlay/AA 双双支持自动/白天/夜间主题；CarPlay 匹配 1280×720 流可免重启切流，新增 <code>Legacy 480p *</code> 与 AA DPI 滑块；新增自动开启、连接/切回自动续播、<code>MEDIA/TEL/NAV</code> 按键转发、行车浮窗左/右位置可选、解码分辨率与 FPS 同显，以及持久化会话日志（<code>Advanced → Logging</code>）。"
        },
        {
          "type": "fix",
          "html": "<strong>OE 接管与倒车 PDC 稳定性大幅提升</strong>：消除启动卡顿、加快内存扫描、修复退出 PDC 后正常返回 CarPlay/AA、同步多媒体勾选状态与按键防抖；Radxa ZERO 3W 无线桥接新增蓝牙 rfkill 自动解锁、修复 <code>hciattach</code> 卡死及 AIC8800 蓝牙假死自动重启。"
        }
      ]
    },
    {
      "id": "jayjay:v2026.12.08",
      "repoId": "jayjay",
      "repoLabel": "JayJay3071",
      "tag": "v2026.12.08",
      "publishedAt": "2026-12-08T10:00:00Z",
      "prerelease": true,
      "curated": true,
      "autoAdded": false,
      "extraTags": [
        "基于 valinet 12.04.13"
      ],
      "summary": "合并 12.04.13 免蓝牙架构 + 仪表盘环岛车道与连续重启防砖保护",
      "url": "https://github.com/JayJay3071/nbt-android-auto/releases/tag/v2026.12.08",
      "assets": [
        {
          "name": "NBT-AndroidAuto-Installer-2026.12.08.exe",
          "url": "https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.12.08/NBT-AndroidAuto-Installer-2026.12.08.exe",
          "sizeMB": 18.61
        },
        {
          "name": "NBT-AndroidAuto-Python-2026.12.08.zip",
          "url": "https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.12.08/NBT-AndroidAuto-Python-2026.12.08.zip",
          "sizeMB": 2.28
        },
        {
          "name": "SHA256SUMS.txt",
          "url": "https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.12.08/SHA256SUMS.txt",
          "sizeMB": 0.0
        }
      ],
      "changes": [
        {
          "type": "new",
          "html": "首次合入 <code>valinet 2026.12.04.13</code> 免蓝牙 USB 独立音源、原车麦通话、<code>ConnectedDrive</code> 菜单入口、<code>OPTION</code> 集成菜单及行车电脑浮窗。"
        },
        {
          "type": "new",
          "html": "保留并增强 <code>JayJay</code> 特色功能：仪表盘苹果地图环岛出口与车道引导、中控收音机实体切歌键、通话中转/按方向盘滚轮调回挂断页，以及<strong>连续重启防砖保护</strong>（开机 3 分钟连启 3 次自动禁用）。"
        },
        {
          "type": "chg",
          "html": "安装器拒绝覆盖 <code>≤2026.11.28</code> 旧包，强制先卸载并重启再装。"
        }
      ]
    },
    {
      "id": "valinet:v2026.12.04.13-fbab094a",
      "repoId": "valinet",
      "repoLabel": "valinet 上游",
      "tag": "2026.12.04.13",
      "publishedAt": "2026-12-04T13:00:00Z",
      "prerelease": false,
      "curated": true,
      "autoAdded": false,
      "extraTags": [
        "含 Kammelleon 12.08 修复"
      ],
      "summary": "确立免蓝牙 USB 音源、60fps 硬解与倒车重启衍生修复",
      "url": "https://github.com/valinet/nbt-android-auto/releases",
      "assets": [
        {
          "name": "NBT-AndroidAuto-Installer-2026.12.04.13-fbab094a-python.zip",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.04.13-fbab094a/NBT-AndroidAuto-Installer-2026.12.04.13-fbab094a-python.zip",
          "sizeMB": 2.25
        },
        {
          "name": "NBT-AndroidAuto-Installer-2026.12.04.13-fbab094a.exe",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.04.13-fbab094a/NBT-AndroidAuto-Installer-2026.12.04.13-fbab094a.exe",
          "sizeMB": 17.72
        },
        {
          "name": "SHA256SUMS.txt",
          "url": "https://github.com/valinet/nbt-android-auto/releases/download/v2026.12.04.13-fbab094a/SHA256SUMS.txt",
          "sizeMB": 0.0
        }
      ],
      "changes": [
        {
          "type": "new",
          "html": "<code>valinet</code> 确立现代核心架构：原生 USB 音频直出免蓝牙、60fps 硬件解码、可选 800×480 原车分屏、音量条浮层、插线自启及 Radxa ZERO 3W 无线 CarPlay 桥接方案。"
        },
        {
          "type": "fix",
          "html": "衍生分支 <a href=\"https://github.com/Kammelleon/NBT-CarPlay\" target=\"_blank\" rel=\"noopener noreferrer\"><code>Kammelleon/NBT-CarPlay</code></a> 曾针对该版本修复挂倒挡/关闭倒车影像导致主机重启的窗口服务崩溃问题，并实现诊断日志闪存持久化（相关能力现已被 <code>valinet 12.08.15+</code> 覆盖）。"
        }
      ]
    },
    {
      "id": "jayjay:v2026.11.28",
      "repoId": "jayjay",
      "repoLabel": "JayJay3071",
      "tag": "v2026.11.28",
      "publishedAt": "2026-11-28T12:00:00Z",
      "prerelease": false,
      "curated": true,
      "autoAdded": false,
      "extraTags": [],
      "summary": "安装器专项升级：一键重启 NBT 与系统时钟异常预警",
      "url": "https://github.com/JayJay3071/nbt-android-auto/releases/tag/v2026.11.28",
      "assets": [
        {
          "name": "NBT-AndroidAuto-Installer-2026.11.28.exe",
          "url": "https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.11.28/NBT-AndroidAuto-Installer-2026.11.28.exe",
          "sizeMB": 18.17
        },
        {
          "name": "NBT-AndroidAuto-Python-2026.11.28.zip",
          "url": "https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.11.28/NBT-AndroidAuto-Python-2026.11.28.zip",
          "sizeMB": 1.84
        },
        {
          "name": "SHA256SUMS.txt",
          "url": "https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.11.28/SHA256SUMS.txt",
          "sizeMB": 0.0
        }
      ],
      "changes": [
        {
          "type": "new",
          "html": "安装器加入 <strong>Restart NBT</strong> 诊断复位按钮，安装结束自动提示重启；若检测到车机时钟早于 2020 年立即弹窗警告，预防 AA 断连。"
        }
      ]
    },
    {
      "id": "jayjay:v2026.11.26",
      "repoId": "jayjay",
      "repoLabel": "JayJay3071",
      "tag": "v2026.11.26",
      "publishedAt": "2026-11-26T12:00:00Z",
      "prerelease": false,
      "curated": true,
      "autoAdded": false,
      "extraTags": [],
      "summary": "早期里程碑修复：根治拔线重启、修首次配对卡死与蓝牙顺序",
      "url": "https://github.com/JayJay3071/nbt-android-auto/releases/tag/v2026.11.26",
      "assets": [
        {
          "name": "NBT-AndroidAuto-Installer-2026.11.26.exe",
          "url": "https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.11.26/NBT-AndroidAuto-Installer-2026.11.26.exe",
          "sizeMB": 18.17
        },
        {
          "name": "NBT-AndroidAuto-Python-2026.11.26.zip",
          "url": "https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.11.26/NBT-AndroidAuto-Python-2026.11.26.zip",
          "sizeMB": 1.84
        },
        {
          "name": "SHA256SUMS.txt",
          "url": "https://github.com/JayJay3071/nbt-android-auto/releases/download/v2026.11.26/SHA256SUMS.txt",
          "sizeMB": 0.0
        }
      ],
      "changes": [
        {
          "type": "fix",
          "html": "移除 USB 传输超时并在断开前正确回收队列，根治拔线引发整机重启；配对密钥改为持久化保存，解决 iPhone 首次配对弹不出“信任”框（#21）；新增苹果地图仪表盘环岛与车道引导。"
        }
      ]
    },
    {
      "id": "jayjay:v2026.11.10.2-11.24.2",
      "repoId": "jayjay",
      "repoLabel": "JayJay3071",
      "tag": "v2026.11.10.2 – 11.24.2",
      "publishedAt": "2026-11-24T12:00:00Z",
      "prerelease": false,
      "curated": true,
      "autoAdded": false,
      "extraTags": [
        "引入 valinet 核心组件"
      ],
      "summary": "初代原型、首次有线 CarPlay 与 1280×480 点对点硬解",
      "url": "https://github.com/JayJay3071/nbt-android-auto/releases",
      "assets": [],
      "changes": [
        {
          "type": "new",
          "html": "<code>11.10.2</code> 实现初代 AA 投屏；<code>11.24</code> 借蓝牙虚拟 iPod 首次打通原车出声；<code>11.24.2</code> 首次引入 <code>nbt_carplay</code> 与 <code>nbt_decoder</code>，支持有线 CarPlay 与 1280×480 硬件解码，修复音频 44.1 kHz 延迟与长途焦点耗尽。"
        }
      ]
    }
  ]
};
