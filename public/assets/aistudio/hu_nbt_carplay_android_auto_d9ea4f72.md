# 宝马 HU_NBT 主机直刷有线 CarPlay / Android Auto 完整教程

## 适用前提与准备

* **适用主机**：仅限老款 **HU_NBT（ID4）** 大主机；不适用于 CIC、EntryNav / EntryNav2 小主机及 NBT EVO（ID5/ID6）。
* **硬件工具**：Windows 笔记本电脑（带网口或 USB 转网口）、ENET 数据线、空白 U 盘（建议 32GB 及以下，格式化为 **FAT32**）。
* **软件工具**：`HU Tool 2.6`（`ver2.6PRE`）以及对应 GitHub 开源项目的刷机程序。
* **电脑网络配置**：将电脑有线网卡设为**自动获取 IP（DHCP）**；整个操作期间建议**关闭电脑 Wi-Fi、VPN 及系统防火墙**，避免路由干扰。

---

## 一、通过 U 盘临时开启 31 端口

1. 打开 `HU Tool 2.6`，点击 **Patching** → 选择 **NBT SSH**，将生成的补丁文件保存到已格式化为 **FAT32** 的 U 盘根目录。
2. 将文件名重命名为 `UPD12345.BIN`，并确保 U 盘内没有其他文件。
3. 上车**启动发动机**保持供电稳定，连接好 ENET 线（一端接车辆 OBD 口，另一端接电脑网口）。
4. 将 U 盘插入**中央扶手箱内的 USB-A 接口**。
5. 在车机屏幕进入 **设置 → 软件更新 → 更新软件**。屏幕提示“目前无法进行操作，请稍后再试”属于正常现象，此时临时 SSH 端口（**31 端口**）已触发开启。

---

## 二、连接 31 端口并永久开启 22 端口

> **关键防变砖节点**：执行下方 `setk`、`store` 至 `exit` 期间，**切勿熄火、断电或断开 ENET 线**，防止系统持久化存储写入损坏。

1. 插上 ENET 线后等待约 30 秒，待电脑有线网卡自动获取到 `169.254.x.x` 网段地址。按 `Win + R` 输入 `cmd` 打开终端，测试连通性：
   ```cmd
   ping 169.254.199.99
   ```
2. 测试 31 端口是否已开启（输出 `TcpTestSucceeded : True` 即为成功）：
   ```cmd
   powershell Test-NetConnection 169.254.199.99 -Port 31
   ```
3. 使用兼容旧版加密算法的命令通过 SSH 登录车机：
   ```cmd
   ssh root@169.254.199.99 -p 31 -o HostKeyAlgorithms=+ssh-rsa,ssh-dss -o MACs=+hmac-sha1,hmac-md5,hmac-sha1-96,hmac-md5-96
   ```
4. 首次连接提示确认指纹时输入 `yes` 回车；随后输入 root 密码并回车（输入时屏幕不显示字符，建议手动输入并注意大小写）：
   ```text
   ts&SK412
   ```
5. 当终端出现 `hu-intel:/dev/shmem>` 提示符后，**逐行输入以下命令（每输完一行按一次回车）**：
   ```text
   sysetshell
   connect
   login Diagnose
   setk SYS_DEBUG=0x01
   store
   exit
   ```
6. 执行完 `exit` 并重新回到 `hu-intel:/dev/shmem>` 后，关闭电脑终端。
7. **拔掉 U 盘，并可安全拔下 ENET 线**（写入已完成，此时拔线不会变砖，且能避免锁车时触发 OBD 防盗报警或阻碍车辆进入休眠）。
8. 车辆熄火、下车锁车，静置 **10 分钟**待车机彻底进入深度休眠，使永久 22 端口配置生效。

---

## 三、验证 22 端口并刷入程序

1. 休眠结束后重新上车**启动发动机**，插好 ENET 线（不再需要插 U 盘）。
2. 打开电脑终端，测试 22 端口是否已永久开启（返回 `TcpTestSucceeded : True` 表示成功；若失败请从第一步重试）：
   ```cmd
   powershell Test-NetConnection 169.254.199.99 -Port 22
   ```
3. 打开 GitHub 开源刷机工具，保持着车及 ENET 线连接稳定，按以下顺序刷写：
   * 点击 **Search** 自动搜索并获取车辆 IP；
   * 输入密码 `ts&SK412`；
   * 点击 **Install/Update** 开始安装，等待界面提示 **Done**。
4. **重启 iDrive 主机**：长按中控音量旋钮约 20–30 秒至屏幕黑屏后松手，等待系统重启；若长按无反应，可直接拔掉 ENET 线、熄火锁车静置 5–10 分钟。
5. 重启完成后，在车机多媒体界面中即可看到 CarPlay / Android Auto 入口。

---

## 四、常见报错与排错参考

* **Ping 不通 `169.254.199.99`**：在终端执行 `ipconfig`，检查有线网卡是否成功拿到 `169.254.x.x` IP；确认电脑 Wi-Fi、防火墙和代理软件均已关闭。
* **31 端口始终为 `False`**：核对 U 盘是否为纯 FAT32 分区、文件名是否为 `UPD12345.BIN` 且在根目录；优先换用小容量 USB 2.0 U 盘测试。若多次尝试均无效，可能是主机固件版本过老或已修补该漏洞。
* **SSH 报错算法不匹配**：新版 Windows OpenSSH 若提示 `no matching key exchange method` 或加密套件错误，可在 SSH 命令末尾补充参数：
  ```cmd
  -o KexAlgorithms=+diffie-hellman-group1-sha1 -o Ciphers=+aes128-cbc,3des-cbc
  ```
* **刷完无入口或无声音**：确认所刷开源项目是否要求车机预先开启相关编码（如 `6NR` / `REMOTE_HMI`）或手动切换音频输出通道，具体以对应 GitHub 项目的 README 说明为准。