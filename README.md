# 女巫镇 · Salem 1692

[打开网页版](https://zizhe.io/salem/)　·　[游戏规则](RULES.md)　·　[下载 iPhone 开房包](https://zizhe.io/salem/downloads/salem.zip)　·　[下载电脑开房包](https://zizhe.io/salem/downloads/salem-lan.zip)　·　[下载单机版](https://zizhe.io/salem/downloads/salem-offline.zip)　·　[直接打开单机网页](https://zizhe.io/salem/downloads/salem.html)

2–12 人中文聚会桌游。每个人用自己的手机查看身份和手牌，面对面讨论，由游戏自动处理出牌、审判、传染、夜袭和胜负。

## 选一种玩法

| 场景 | 怎么开始 |
| --- | --- |
| 手机都能上网 | 用 Safari 打开网页版，房主点「创建房间」，其他人扫码、点邀请链接或在同一线路输入四位房号。无需注册和安装。 |
| 只有 Wi-Fi，所有人用 iPhone | 房主下载 iPhone 开房包，按 [iPhone 说明](IPHONE.md) 用 a-Shell mini 运行。其他人扫码加入。 |
| 车上只有 iPhone | 房主提前下载 [iPhone 开房包](IPHONE.md)，用同一台手机开个人热点和房间。朋友连上热点后，房主点「本机开热点」生成二维码。需要热点允许设备访问房主。 |
| 只有 Wi-Fi，有电脑 | 下载电脑开房包，按 [电脑说明](LAN.md) 运行，手机扫电脑上的二维码。 |
| 一个人先试试 | 网页点「本机试玩」自动加入三名电脑玩家，人数可以调整。也可以下载单机 ZIP，解压后直接打开 salem.html。 |

**房主开局前可以选择基础版或角色版。** 基础版保留女巫、警长、村民身份，跳过公开角色和技能。角色版有 15 个公开角色。2–3 席自动补幽灵，4–12 席为标准局。进阶规则在标准局单独开关。

## 网页联机须知

- 网页使用 GitHub Pages 托管。房主浏览器负责运行牌局。保持房主页面在前台，避免锁屏。网页同一标签页普通刷新可以恢复，关闭标签页、清除网站数据或退出房间会丢失进度。下载的局域网版本使用另一套独立的房间。
- 网络不好时，所有人回到首页选择相同线路再开房。可选 EMQX、HiveMQ 和 Mosquitto 公共测试服务，可用性取决于当地网络和服务状态。房主手机离线期间，其他人需要等待房主重连。
- Web Crypto 使用 ECDH 和 AES-GCM 保护手牌、身份与动作。房号、连接时间、消息大小等信息可见。四位房号仅用于找房，推荐扫描房主二维码或使用包含房主公钥的邀请链接。开局前核实座位。不要在聊天里发送敏感信息。
- 网页在支持的浏览器上会缓存游戏资源，第一次打开需要网络。缓存完整后可在没网时进入本机试玩。多人离线联机请提前下载局域网包。
- iPhone 上建议在 Safari 中玩。把网页添加到主屏幕后也可从图标启动。单机 HTML 适合用电脑浏览器打开，部分手机的文件预览不会执行游戏脚本。

## 开发与发布

- 在仓库根目录执行 `python3 -m http.server 8000 --bind 127.0.0.1`，访问 `http://localhost:8000/` 调试静态网页版。公开部署使用 HTTPS，GitHub Pages 发布源选 `main` 分支根目录。
- 电脑局域网服务使用 Node.js 18 或更新版本，执行 `node server.js`。不需要安装 npm 依赖。
- 规则在 `game.js`，房间在 `rooms.js`，界面在 `public/`。网页版通过 `web/online.js` 连接 MQTT，房主的本地操作记录用于恢复未完成的回合。局域网版独立运行。
- 修改后用 Python 3 执行 `python3 build.py`，生成静态入口、浏览器规则引擎和三种下载包。更新 `sw.js` 缓存版本后一起提交。用 `node --test` 执行测试，需要 Python 3 和本机端口监听权限。

## 来源与许可

非官方桌游辅助工具，按 Salem 1692 第 5 次印刷规则实现，规则与补充约定详见 [RULES.md](RULES.md)。游戏名称与相关权利归各自权利人所有。

联机方式参考 [Avalon](https://github.com/zhang-zizhe/avalon/tree/claude/avalon-web-game-1f2scx)，Web Crypto 辅助函数与随附 MQTT.js 来自该项目。MQTT.js 使用 [MIT 许可](web/MQTT-LICENSE.txt)。二维码库由 Kazuhiko Arase 编写，见 [二维码许可](vendor/QRCode/LICENSE)。中文标题字体为 Noto Serif CJK SC 子集，见 [OFL](vendor/OFL.txt)。
