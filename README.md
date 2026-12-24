# 联机连连看 (Lianliankan Multiplayer)

一个零外部依赖、支持 **1–6 人实时联机** 的网页版连连看游戏。基于原生 Node.js ESM、自定义 RFC 6455 WebSocket 服务端、原生 HTML/CSS/ES Modules 与 SVG 动画构建，开箱即用，无需 `npm install` 或任何构建步骤。

## 主要特性

- **1–6 人联机房间**：生成 4 位房间号，支持一键复制邀请链接（`?room=XXXX`），自动分配专属玩家配色与头像。
- **两种对战模式**：
  - **同屏抢消 (`shared`)**：所有人同时在同一张棋盘上抢先消除，实时显示其他玩家的选中框与专属颜色连线光束。
  - **同图竞速 (`race`)**：所有人拿到完全相同的初始棋盘种子，独立竞速清盘；首位清盘后触发 15 秒冲刺倒计时。
- **三种棋盘规格**：极速局 (`6×10`)、标准局 (`8×12`)、混战局 (`10×14`)。
- **三套高对比主题**：水果甜点、可爱动物、趣味百宝箱（每套 24 种高辨识度图案与配色）。
- **连击计分与辅助机制**：连击加成、提示高亮（每局 3 次）、竞速模式手动重排（每局 2 次）、死局检测与自动重排。
- **社交与容错**：房间内/游戏内快捷表情与聊天、断线重连（凭 `sessionToken` 自动恢复对局）、房主退出自动迁移、Web Audio 合成音效、桌面与手机响应式布局。

## 快速开始

### 本地启动

```bash
npm start
```

服务默认监听 `0.0.0.0:3000`，启动后终端会打印本机与局域网访问地址：

- 本机：`http://localhost:3000`
- 局域网：`http://<你的局域网IP>:3000`

可以通过环境变量修改端口：

```bash
PORT=8080 npm start
```

### 局域网与朋友联机

1. 确保朋友和你连接在同一个 Wi-Fi / 局域网下。
2. 房主点击「创建房间」，再点击「复制邀请链接」。
3. 若复制的是 `localhost` 地址，将 `localhost` 替换为终端显示的局域网 IP 后发给朋友即可打开加入。

### 公网联机（远程朋友）

#### 方式一：Cloudflare Tunnel 临时公网隧道

安装 `cloudflared` 后，在另一个终端运行：

```bash
cloudflared tunnel --url http://localhost:3000
```

将生成的 `https://*.trycloudflare.com` 链接发给朋友即可直接联机（支持 WebSocket）。

#### 方式二：部署到云平台

本项目零依赖，可直接部署到 Render、Railway、Zeabur 等支持 Node.js 的平台：

- **Build Command**：留空
- **Start Command**：`npm start`
- **Port**：自动读取 `process.env.PORT`

## 运行测试

```bash
npm test
```

## 项目结构

```text
server/
  gameEngine.js    # 棋盘生成、0/1/2折寻路、死局检测与重排、计分
  ws.js            # RFC 6455 WebSocket 协议实现
  roomManager.js   # 1-6人房间状态机、双模式逻辑、重连与房主迁移
  index.js         # HTTP 静态资源服务与服务启动入口
public/
  index.html       # 四视图页面（首页 / 房间大厅 / 对战区 / 结算弹窗）
  css/style.css    # 响应式现代桌面游戏样式
  js/themes.js     # 3 套 24 图案主题定义
  js/sound.js      # Web Audio 合成音效
  js/boardRenderer.js # 棋盘 DOM、SVG 连线、飘字、远端选中框渲染
  js/app.js        # WebSocket 客户端与 UI 交互状态管理
test/
  gameEngine.test.js  # 核心算法单元测试
  multiplayer.test.js # 服务端与 6 人联机集成测试
```
