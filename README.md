# 安财校园通 · 应用下载与介绍站

一个**零构建、零依赖**的纯静态单页站点，用于展示 App 功能并提供 APK 下载。
可直接部署到 **Cloudflare Pages** 或 **GitHub Pages**（都免费），APK 放在 **GitHub Releases**。

> 目录里没有 `package.json`、没有打包步骤：Git 推上去，CDN 自动发布。

---

## 目录结构

```
campus-app-site/
├─ index.html                  # 首页（全部内容都在这里）
├─ 404.html                    # 404 页面
├─ site.webmanifest            # PWA 清单
├─ robots.txt / sitemap.xml    # SEO
├─ _headers                    # Cloudflare Pages 响应头（缓存 + 安全头）
├─ _redirects                  # Cloudflare Pages 重定向
├─ .nojekyll                   # GitHub Pages 跳过 Jekyll
├─ .gitignore
├─ assets/
│  ├─ css/main.css             # 全部样式（改 :root 变量即可换主题色）
│  ├─ js/config.js             # ★ 唯一需要改的配置文件
│  ├─ js/main.js               # 交互逻辑（版本号 / 下载链接 / 更新日志渲染）
│  └─ img/favicon.svg
└─ .github/workflows/release-apk.yml   # 可选：自动把 dist/*.apk 发到 Releases
```

---

## 三分钟上手

1. **改配置**：打开 `assets/js/config.js`，填上你的 GitHub 用户名 / 仓库名、下载地址、更新日志。
2. **本地看一眼**：双击 `index.html`，或
   ```bash
   python -m http.server 8080   # 然后访问 http://localhost:8080
   ```
3. **推上 GitHub**，再按 [DEPLOY.md](DEPLOY.md) 接 Cloudflare Pages（推荐）或 GitHub Pages。

---

## 页面主要内容

| 区块 | 说明 |
| --- | --- |
| Hero | 应用名、版本号、体积、下载按钮、手机界面预览（可点击切换课表 / 一卡通） |
| 数据条 | 聚合系统数、余额加载速度、包体积、无第三方中转 |
| 核心功能 | 9 张功能卡：课表、选课、一卡通、成绩、第二课堂、电费、培养方案、小部件、上课提醒 |
| 界面预览 | 三张界面示意图（纯 CSS 绘制，想换真实截图见下方说明） |
| 产品亮点 | 一次登录、会话恢复、Cookie 隔离、数据本机 |
| 更新日志 | 由 `config.js` 的 `changelog` 自动渲染成时间线 |
| 安装指南 | 三步安装 + 小提示 |
| 下载区 | 版本信息表、下载按钮、复制链接、提取码、SHA-256 |
| 常见问题 | 6 条 FAQ（`<details>` 手风琴，无需 JS） |

## 换成真实截图

「界面预览」目前是 CSS 画的示意图。要换成真机截图：

```html
<figure class="shot reveal">
  <img src="assets/img/screen-timetable.png" alt="课表界面" style="border-radius:14px">
  <figcaption><b>周网格课表</b><span>今日列高亮</span></figcaption>
</figure>
```

建议截图宽度 720px、PNG 压缩后 < 150 KB，放在 `assets/img/`。

## 自动读取最新版本

在 `config.js` 里填好：

```js
app:      { apkName: "-v1.20.0-release.apk" },
github:   { owner: "dengmawen57-cmd", repo: "Aufe-Campus-App", assetPattern: "\\.apk$" },
download: { releaseUrl: "https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/download/v1.7.1/-v1.20.0-release.apk" }
```

> 当前 tag（`v1.7.1`）和文件版本（`1.20.0`）对不上，所以 `ui.useGithubApi: false`，版本号走静态值；
> 等 tag 规范成 `v1.20.0`、文件名固定成 `aufecampus.apk`，再打开自动读取即可。

页面加载时会调用 `api.github.com` 读取**最新 Release**，自动更新：
版本号、发布日期、APK 体积、下载按钮地址（指向 `browser_download_url`）。
结果缓存 10 分钟；API 失败（限流 / 离线 / 私有仓库）回落到 `download.releaseUrl`。

> 匿名调用 GitHub API 限 60 次/小时/IP，个人站点完全够用；想更多可加 Cloudflare Workers 中转。

## 两条下载线路（只走 GitHub）

国内直连 GitHub 往往只有几十 KB/s，所以下载区默认给加速线路；两条线指向同一个 Release 文件，没有第三方网盘。

| 线路 | 地址形态 | 说明 |
| --- | --- | --- |
| 加速（默认） | `https://gh-proxy.com/` + GitHub 链接 | 反向代理，国内多数网络可用 |
| 直连 | `https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/download/v1.7.1/-v1.20.0-release.apk` | 海外或直连顺畅时更快 |

配置在 `config.js` 的 `download.proxies`（数组，第一个用于主按钮）：

```js
proxies: [
  { name: "gh-proxy", prefix: "https://gh-proxy.com/" },
  { name: "ghfast",   prefix: "https://ghfast.top/" }
],
preferred: "proxy"   // proxy / direct；只想留直连就改 "direct" 或清空 proxies
```

页面上的按钮用 `data-channel` 指定线路，`data-copy-channel` 的按钮单独复制该线路地址。
更稳的做法是自建 Cloudflare Worker 反代 → 填 `download.mirrorUrl`，页面会自动多一行「镜像站」（代码见 DEPLOY.md 4.6）。

## 本地验证清单

- [ ] 手机宽度下导航折叠正常，汉堡菜单能展开
- [ ] 两条线路按钮各自指向正确地址，每行「复制」有 toast
- [ ] 控制台无报错；关闭 JS 后下载链接仍可用（HTML 里已写兜底 `href`）
- [ ] `prefers-reduced-motion` 下动画关闭

---

部署细节、域名、DNS、缓存、排错 → 见 **[DEPLOY.md](DEPLOY.md)**。
