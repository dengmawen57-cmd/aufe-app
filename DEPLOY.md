# 部署指南 · GitHub + Cloudflare Pages（全免费）

> 适用对象：只有这个目录、一个 GitHub 账号、一个 APK 文件，想把「应用介绍 + 下载」做成一个能长期用的官网。
> 全程 **0 元**，不买服务器、不装 Node、不需要会前端框架。

---

## 0. 先看懂整体架构

```
                         ┌──────────────────────────────┐
   你的电脑 ──git push──▶ │  GitHub 仓库（只放网站代码）  │
                         └──────────────┬───────────────┘
                                        │ 自动构建（无构建，直接发布）
                                        ▼
                         ┌──────────────────────────────┐
      用户访问 ─────────▶ │  Cloudflare Pages（CDN 托管） │
                         └──────────────┬───────────────┘
                                        │ 点击「下载」
                                        ▼
                         ┌──────────────────────────────┐
                         │  GitHub Releases（放 APK）    │
                         │  releases/latest/download/... │
                         └──────────────────────────────┘
```

三个关键点：

1. **网站代码**放 GitHub 仓库，Cloudflare Pages 连着仓库自动发布 —— 以后改文案只要 `git push`。
2. **APK 不放仓库**（仓库单文件上限 100 MB，且会把仓库撑爆），放 **Releases**，单文件可到 2 GB，还有永久直链。
3. **域名**可选：先用免费的 `xxx.pages.dev`，满意了再绑自己的域名。

---

## 1. 前置准备

| 需要 | 说明 | 检查命令 |
| --- | --- | --- |
| GitHub 账号 | 免费版足够 | — |
| Git | Windows 装 [Git for Windows](https://git-scm.com/download/win) | `git --version` |
| APK 文件 | 已签名的 release 包 | 见下方「签名说明」 |
| （可选）自己的域名 | 不绑也能用 | — |

**APK 签名说明**

- 自己打包：`./gradlew assembleRelease` → `app/build/outputs/apk/release/app-release.apk`
- 必须使用**固定 keystore** 签名，否则用户升级时会被系统判定为「不同应用」，只能卸载重装、数据全丢。
- 记下 `SHA-256`，填到 `config.js` 的 `app.fileHash`，让用户能校验下载是否被篡改：

```powershell
# Windows PowerShell 计算 APK 的 SHA-256
Get-FileHash .\app-release.apk -Algorithm SHA256 | Format-List
```

---

## 2. 第 1 步：本地先跑起来

```powershell
cd D:\Download\campus-app-site
# 方式一：直接双击 index.html（能看样式，但 fetch 读 GitHub API 可能被浏览器拦）
# 方式二（推荐）：起一个本地静态服务器
python -m http.server 8080
# 浏览器打开 http://localhost:8080
```

**先改配置**：打开 `assets/js/config.js`，至少改这三处 ——

```js
app: { version: "1.20.0", size: "约 15.2 MB", ... }
github:   { owner: "dengmawen57-cmd", repo: "Aufe-Campus-App" }
download: { releaseUrl: "https://github.com/…/releases/download/v1.7.1/-v1.20.0-release.apk",
            proxies: [{ prefix: "https://gh-proxy.com/" }] }
```

---

## 3. 第 2 步：创建 GitHub 仓库并推送

### 3.1 网页创建

1. 打开 <https://github.com/new>
2. **Repository name**：`Aufe-Campus-App`（你的仓库已经是这个名字，直链里的路径必须与之一致）
3. 可见性：**Public**（Cloudflare Pages 免费版可连私有仓库，但 Public 更简单，也方便别人看 Issues）
4. **不要**勾选 "Add a README file"，保持空仓库
5. Create repository

### 3.2 命令行推送（Windows PowerShell）

```powershell
cd D:\Download\campus-app-site

git init -b main
git config user.name  "你的名字"
git config user.email "你的邮箱"

git add .
git commit -m "feat: 应用下载与介绍站首版"

# 把 OWNER 换成你的 GitHub 用户名
git remote add origin https://github.com/dengmawen57-cmd/Aufe-Campus-App.git
git push -u origin main
```

> 第一次 `push` 会弹浏览器授权。推荐装 [GitHub CLI](https://cli.github.com/) 后执行 `gh auth login`，之后推送免密。
> 若报 `remote origin already exists`，先 `git remote set-url origin <新地址>`。

推完刷新仓库页面，应该能看到 `index.html`、`assets/` 等文件。

---

## 4. 第 3 步：上传 APK 到 Releases（关键）

### 4.1 网页上传（最省事）

1. 仓库页面右侧 **Releases** → **Create a new release**（或直接访问 `https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/new`）
2. **Choose a tag** 输入 `v1.20.0` → 点 **Create new tag on publish**
3. **Release title**：`安财校园通 v1.20.0`
4. 描述里粘更新日志（页面上的 `changelog` 可以复制过来）
5. **Attach binaries** 把 `aufecampus.apk` 拖进去（≤ 2 GB）。文件名**别以 `-` 开头**，也不要在名字里写版本号，直链才能长期不变
6. **Publish release**

发布后得到永久直链（注意文件名要和拖进去的完全一致，含大小写）：

```
https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/latest/download/aufecampus.apk
```

`latest` 永远指向最新一次非草稿、非预发布（prerelease）的 Release —— 所以**每次发新版本都要新建一个 Release 并上传 APK**，不要只改 tag。

### 4.2 命令行上传（gh CLI）

```powershell
gh release create v1.21.0 ".\aufecampus.apk" `
  --repo dengmawen57-cmd/Aufe-Campus-App `
  --title "安财校园通 v1.21.0" `
  --notes "更新说明"
```

### 4.3 用 Actions 自动发布（推荐长期用）

仓库里已带 `.github/workflows/release-apk.yml`：把 APK 放到 `dist/` 目录，推一个 `v*` tag 就自动建 Release 并算 SHA-256。

```powershell
New-Item -ItemType Directory -Force dist | Out-Null
Copy-Item "D:\build\app-release.apk" "dist\aufecampus.apk"

git add dist -f          # dist 默认被 .gitignore 忽略，需 -f 强制加入
git commit -m "chore: add v1.20.0 apk"
git push
git tag v1.20.0
git push origin v1.20.0  # 推 tag 触发 Actions
```

> 更规范的做法是 APK 不进 Git 历史（每次几十 MB 会越来越大）。长期项目建议改成：Actions 里直接编译 Android 源码产出 APK 再发布。若你把 App 源码也放到同一仓库的 `app/` 子目录，把 workflow 改成 `./gradlew assembleRelease` + `softprops/action-gh-release` 即可。

### 4.4 回填配置（本项目已填好，可直接抄）

```js
// assets/js/config.js —— 当前线上值的等价写法
app: {
  version: "1.20.0",
  updated: "2026-12-01",
  size: "约 15.2 MB",
  apkName: "-v1.20.0-release.apk"      // 就是 Release 里的实际文件名
},
github: { owner: "dengmawen57-cmd", repo: "Aufe-Campus-App", assetPattern: "\\.apk$" },

download: {
  // 直接指向当前这个 Release 资产（不是 latest，原因见 4.5 的「tag 与版本不一致」）
  releaseUrl: "https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/download/v1.7.1/-v1.20.0-release.apk",

  // 加速前缀：页面主按钮 = 前缀 + 上面的链接
  proxies: [
    { name: "gh-proxy", prefix: "https://gh-proxy.com/" },
    { name: "ghfast",   prefix: "https://ghfast.top/" }
  ],
  preferred: "proxy"        // 只想留直连就改成 "direct"，或把 proxies 清空

  // 没有网盘，lanzouUrl / password 留空 → 页面不显示那一行
}
```

> `proxies` 是数组，页面用第一个前缀拼链接，其余留作「换一条试试」的手动备份；失效的挪到末尾或删掉即可。

**这个仓库现在的三个坑**（写在这免得下次踩）：

| 现象 | 原因 | 建议 |
| --- | --- | --- |
| 页面版本显示成 `v1.7.1` | Release 的 tag 是 `v1.7.1`，但文件是 `-v1.20.0-release.apk` | 所以 `config.js` 里 `ui.useGithubApi: false`，版本用静态值；tag 规范后再打开自动读取 |
| 文件名以 `-` 开头 | 上传时名字没改 | 命令行里要写 `.\-v1.20.0-release.apk` 或被当成参数；下次建议改名 `aufecampus.apk` |
| Release 标题写的是 `1.12.0` | 标题和 tag、和文件三处不一致 | 统一成 `v1.20.0`，否则 `latest` 链接会永远指向「看着对不上」的东西 |


### 4.5 国内提速：加速线路怎么用

**原理**：`gh-proxy.com` 这类服务就是反向代理，规则是「把 GitHub 链接整段拼在它后面」：

```
原始： https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/download/v1.7.1/-v1.20.0-release.apk
加速： https://gh-proxy.com/https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/download/v1.7.1/-v1.20.0-release.apk
```

代理替你去连 GitHub 再把字节流转回来，所以你连的是国内可达的域名。**文件内容不变**，`latest → objects.githubusercontent.com` 的跳转也由代理跟随，前端不用处理。

**页面已经内置**：`config.js` 的 `proxies` 填好后，导航栏、Hero、下载区主按钮全部走加速线路；`data-channel="direct"` 走原链，`data-channel="lanzou"` 走网盘；每行都有「复制」单独取地址。

**可用前缀**（任选，失效就换）：

| 前缀 | 备注 |
| --- | --- |
| `https://gh-proxy.com/` | 当前默认，支持 release / raw / archive |
| `https://ghfast.top/` | 备选，镜像站常轮换域名 |
| `https://ghproxy.net/` | 备选 |
| `https://gh.api.99988866.xyz/` | 老牌，时快时慢 |

验证一条线路是否有效（不下载整个包，只看响应头）：

```powershell
curl.exe -I -L --max-time 20 "https://gh-proxy.com/https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/download/v1.7.1/-v1.20.0-release.apk"
```

看到 `HTTP/1.1 200` 且 `content-length` 与 APK 实际大小一致即可；`404` 多半是文件名或仓库写错，`502 / 521` 是代理自己挂了，换下一个前缀。

**注意事项**

1. 公益代理不承诺 SLA，节假日限速、偶发 502 都正常，所以页面保留三线路，别把主下载只挂在一个前缀上。
2. 第三方代理理论上可以替换文件（极少见但存在），所以下载区留了 SHA-256 位，让用户能对。
3. 有些代理对大文件限速或只放行特定路径；APK 超过 100 MB 时优先自建。
4. 别把带 token 的私有链接丢给公共代理。

### 4.6 自建下载反代（最稳，仍然免费）

Cloudflare Workers 每天 10 万次请求免费，转发自己的仓库既不依赖第三方，也不会被换包：

```js
// workers/download-proxy.js → 绑定 dl.yourdomain.com 后访问 /aufecampus.apk
const REPO = "dengmawen57-cmd/Aufe-Campus-App";
const ASSET = "aufecampus.apk";

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === "/" || url.pathname === "/" + ASSET) {
      const target = `https://github.com/${REPO}/releases/latest/download/${ASSET}`;
      const resp = await fetch(target, { redirect: "follow", cf: { cacheTtl: 3600 } });
      const headers = new Headers(resp.headers);
      headers.set("content-disposition", `attachment; filename="${ASSET}"`);
      headers.set("cache-control", "public, max-age=3600");
      headers.delete("set-cookie");
      return new Response(resp.body, { status: resp.status, headers });
    }
    return new Response("Not Found", { status: 404 });
  }
};
```

这个 worker 是**路径式**的（`/aufecampus.apk`），和 `proxies` 的「前缀拼接」规则不兼容。二选一：

- **省事**：把它填到 `download.mirrorUrl`，页面自动多出一行「镜像站」；
  `mirrorUrl: "https://dl.yourdomain.com/aufecampus.apk"`
- **想进主按钮**：把 worker 改成前缀式，取 `/https://...` 之后的部分当目标：

```js
const u = new URL(request.url);
const i = u.pathname.indexOf("/https://");
const target = decodeURIComponent(u.pathname.slice(i + 1)) + u.search;
```

然后 `proxies` 第一项填 `{ name: "自建", prefix: "https://dl.yourdomain.com/" }`。

---

## 5. 第 4 步：Cloudflare Pages 部署（主推）

### 5.1 注册与连接仓库

1. 打开 <https://dash.cloudflare.com/sign-up> 注册（邮箱即可，不需要信用卡）
2. 左侧菜单 **Workers & Pages** → **Create** → 选 **Pages** 标签 → **Connect to Git**
3. 授权 GitHub（只授权这一个仓库即可）→ 选中 `Aufe-Campus-App` → **Begin setup**

### 5.2 构建设置（照抄这张表）

| 字段 | 填什么 | 说明 |
| --- | --- | --- |
| Project name | `aufecampus` | 决定默认域名 `aufecampus.pages.dev` |
| Production branch | `main` | 推这个分支就发布到正式环境 |
| Framework preset | **None** | 纯静态，不选 Astro/Next 之类 |
| Build command | **留空** | 没有构建步骤 |
| Build output directory | **`/`** | 站点文件就在仓库根目录 |
| Environment variables | 不需要 | — |

点 **Save and Deploy**，等 20~60 秒。

### 5.3 验证

- 打开 `https://aufecampus.pages.dev`，页面应完整加载
- 手机打开看响应式、点下载按钮是否跳到 Releases
- **Deployments** 标签里能看到这次构建日志与文件数

### 5.4 以后怎么更新

推代码即发布，不需要任何手动操作：

```powershell
git add .
git commit -m "docs: 更新 v1.15.0 更新日志"
git push
```

- 推 `main` → 发布到正式域名
- 推其它分支 / 开 PR → 自动生成**预览地址**（形如 `abc123.aufecampus.pages.dev`），可以先看效果再合并

**回滚**：Deployments 列表 → 找到上一个成功的部署 → 右侧 `⋯` → **Rollback to this deployment**。秒级生效。

### 5.5 `_headers` / `_redirects` 已就位

目录里这两个文件 Cloudflare Pages 会**自动识别**，用来做缓存和跳转：

- `_headers`：给 `assets/*` 加一周缓存，给 HTML 加 `no-cache`（改文案后用户立刻看到新版），并补上 `X-Content-Type-Options`、`X-Frame-Options` 等安全头
- `_redirects`：`/download`、`/apk` 都跳到下载区

验证：`curl -I https://aufecampus.pages.dev/assets/css/main.css` 应看到 `cache-control: public, max-age=604800`。

---

## 6. 第 5 步：绑定自己的域名（可选但强烈建议）

> 原因：`*.pages.dev` 在国内部分网络下访问不稳；绑定自己的域名 + Cloudflare 代理后体验明显更好。
> Cloudflare 托管域名**不需要 ICP 备案**（服务器不在境内），但国内访问速度取决于线路，通常"能用但不快"。

### 6.1 情况 A：域名已托管在 Cloudflare（推荐，全自动）

1. Pages 项目 → **Custom domains** → **Set up a custom domain**
2. 输入 `campus.yourdomain.com`（或裸域 `yourdomain.com`）
3. Cloudflare 检测到域名在同一账号下 → 点 **Activate domain**，自动写 DNS、自动签证书
4. 等 1~3 分钟，状态变 **Active** 即可

### 6.2 情况 B：域名在阿里云 / 腾讯云 / 其它 DNS

**先在 Cloudflare 添加站点**（Add a site → 填域名 → 选 Free 计划 → 按提示把域名的 NS 改成 Cloudflare 给的两条 NS），等 NS 生效（几分钟到 24 小时）。

然后回到 Pages → Custom domains 添加，会自动生成记录。手动配置对照：

| 类型 | 名称 | 内容 | 代理状态 |
| --- | --- | --- | --- |
| CNAME | `campus`（或 `www`） | `aufecampus.pages.dev` | 已代理（橙色云） |
| CNAME | `@`（裸域） | `aufecampus.pages.dev` | 已代理（Cloudflare 支持 CNAME 拉平） |

**如果不想迁 NS**（继续用原 DNS 服务商）：

| 类型 | 名称 | 内容 |
| --- | --- | --- |
| CNAME | `campus` | `aufecampus.pages.dev` |

裸域无法用 CNAME 时，用服务商提供的 `ALIAS` / `ANAME` / `URL 转发`（把裸域 301 到 `www` 或 `campus` 子域）。

### 6.3 强制 HTTPS 与 www 归一

- Pages 会自动申请 Let's Encrypt 证书，**Always Use HTTPS** 在 SSL/TLS → Edge Certificates 里打开
- 统一入口：Rules → Redirect Rules 建一条，把 `www.yourdomain.com/*` 301 到 `https://yourdomain.com/$1`（或反过来，二选一，别两边都跳）

### 6.4 别忘了改这三处占位域名

```
index.html      → <link rel="canonical">、og:url、og:image、JSON-LD 里的 downloadUrl
robots.txt      → Sitemap 地址
sitemap.xml     → <loc>
```

---

## 7. 方案 B：GitHub Pages（备选 / 双活）

Cloudflare 是主站；GitHub Pages 可以当**免费备份线路**（两边内容一致，用户哪边能开就用哪边）。

### 7.1 分支发布（最简单）

1. 仓库 → **Settings** → 左侧 **Pages**
2. **Source** 选 `Deploy from a branch`
3. Branch 选 `main`，目录选 **`/ (root)`** → **Save**
4. 等 1~2 分钟，访问 `https://dengmawen57-cmd.github.io/Aufe-Campus-App/`

注意：

- 目录里的 `.nojekyll` 必须保留，否则 Jekyll 会忽略 `_headers`、`_redirects` 这类下划线开头的文件
- 项目页的地址带子路径 `/aufecampus-app/`，本项目的资源全是**相对路径**（`assets/...`），所以能正常工作；如果你改成绝对路径 `/assets/...` 就会 404
- 想用根域名 `OWNER.github.io`，仓库名必须叫 `OWNER.github.io`

### 7.2 自定义域名

Settings → Pages → **Custom domain** 填 `campus.yourdomain.com` → Save（会自动生成 `CNAME` 文件，别删）→ 勾选 **Enforce HTTPS**。

DNS 记录：

| 类型 | 名称 | 内容 |
| --- | --- | --- |
| CNAME | `campus` | `OWNER.github.io` |

裸域用 A 记录：

```
185.199.108.153
185.199.109.153
185.199.110.153
185.199.111.153
```

### 7.3 限制（为什么只当备选）

| 项目 | GitHub Pages | Cloudflare Pages |
| --- | --- | --- |
| 带宽 | 软限制 100 GB/月 | **不限** |
| 仓库/站点体积 | 仓库 1 GB，站点 1 GB | 单文件 25 MiB，文件数 2 万 |
| 构建次数 | 每小时 10 次 | 每月 500 次 |
| 构建时长 | 最长 10 分钟 | 20 分钟 |
| 国内访问 | 经常很慢/打不开 | 明显更快（绑自定义域后） |
| 响应头自定义 | 不支持 | 支持 `_headers` |
| 回滚 | 重新推代码 | 一键 Rollback |
| 函数/接口 | 无 | Pages Functions（免费额度） |

---

## 8. 更新一个版本：照这个清单走

```
[ ] 1. 打新 APK（固定 keystore 签名），记下 SHA-256
[ ] 2. GitHub → Releases → Draft a new release
       tag: v1.21.0，标题、更新说明填好，附上 APK（文件名固定 aufecampus.apk）
       直链不变 → 页面按钮、加速线路全部自动指向新包
[ ] 3. 改 assets/js/config.js
       app.version / app.updated / app.size / app.fileHash
       changelog 顶部插入新版本条目
       （填了 github.owner/repo 的话，版本号/日期/体积会自动读，只需改 changelog）
[ ] 4. 本地刷新看一眼；顺手 curl 一下加速线路有没有 200
[ ] 5. git commit && git push
[ ] 6. Cloudflare Pages 自动重新部署（约 30 秒）
[ ] 7. 手机实测：打开站点 → 下载 → 安装 → 登录
```

**发布前自检**

- 版本号三处一致：Release tag、`config.js`、页面显示
- 旧版本 APK 保留在旧 Release 里（有人可能需要回退）
- 勾了 prerelease 的 Release **不会**被 `latest` 指向 —— 别误勾

---

## 9. 配置文件字段对照（`assets/js/config.js`）

| 字段 | 作用 | 示例 |
| --- | --- | --- |
| `app.name` | 应用名，页头/页脚自动替换 | `"安财校园通"` |
| `app.version` | 兜底版本号（API 取不到时） | `"1.20.0"` |
| `app.updated` | 兜底更新日期 | `"2026-12-01"` |
| `app.size` | 兜底体积文案 | `"约 16 MB"` |
| `app.minAndroid` | 系统要求 | `"Android 7.0+（minSdk 24）"` |
| `app.apkName` | Release 里的 APK 文件名，用于拼直链 | `"aufecampus.apk"` |
| `app.fileHash` | APK 的 SHA-256，填了就显示在下载区 | `"a1b2c3..."` |
| `github.owner` / `repo` | 读取最新 Release / 生成外链 | `"dengmawen57-cmd"` / `"Aufe-Campus-App"` |
| `github.assetPattern` | 只挑匹配的附件 | `"\\.apk$"` |
| `download.releaseUrl` | GitHub 直链（当前指向 v1.7.1 那个资产） | releases/download/… |
| `download.proxies[]` | 加速前缀，第一个用于主按钮 | `{ name, prefix }` |
| `download.preferred` | 主按钮走哪条：`proxy` / `direct` | `"proxy"` |
| `download.proxyNote` | 线路说明文案 | 自定义 |
| `download.lanzouUrl` | 备用网盘地址，留空则不显示该行（本项目已清空） | 可留空 |
| `download.password` | 网盘提取码，留空则隐藏 | 可留空 |
| `download.mirrorUrl` | 第二镜像（自建 Worker / R2），填了自动多一行 | `https://dl.…/aufecampus.apk` |
| `links.repo/issues/releases` | 页头页脚的 GitHub 链接，留空自动隐藏 | — |
| `changelog[]` | 更新日志，页面自动渲染 | 见文件内示例 |
| `ui.useGithubApi` | 关掉就不请求 GitHub API | `true` |

改完不需要重新构建，刷新即可。

---

## 10. 缓存与生效时间

| 内容 | 生效时间 | 说明 |
| --- | --- | --- |
| HTML | 立即 | `_headers` 里设了 `max-age=0, must-revalidate` |
| `assets/css`、`assets/js` | 最长 7 天 | 改了样式想立刻生效：把引用改成 `main.css?v=2` |
| 版本号显示 | ≤ 10 分钟 | 前端对 GitHub API 结果缓存 10 分钟 |
| 自定义域名证书 | 1~3 分钟 | Pages 自动签发 |

急着手动清缓存：Cloudflare 控制台 → 你的站点 → **Caching** → **Purge Everything**（只清 Cloudflare 边缘，浏览器本地缓存需用户强刷）。

---

## 11. 可选增强

**A. 访问统计（免费、无 Cookie）**
Cloudflare 控制台 → **Analytics & Logs** → **Web Analytics** → 添加站点 → 把给的 `<script>` 粘到 `</body>` 前。不采集个人数据，不需要 Cookie 横幅。

**B. 下载计数**
新建 `functions/api/download.js`（Pages Functions，免费额度 10 万次/天）：

```js
export async function onRequestGet() {
  const target = "https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/latest/download/aufecampus.apk";
  return Response.redirect(target, 302);
}
```
把页面按钮改成 `/api/download`，这样所有下载都过一遍 Functions，日志里就有次数（也可接 KV/D1 做精确计数）。

**C. 表单反馈**
不想暴露邮箱，可接 Formspree / Cloudflare Worker + Telegram Bot，1 小时能配好。

**D. 加 `Content-Security-Policy`**
`_headers` 里追加一行即可（注意允许 GitHub API）：

```
/*
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self' https://api.github.com
```

---

## 12. 排错速查

| 现象 | 原因 | 解决 |
| --- | --- | --- |
| Pages 部署成功但页面 404 | Build output directory 填成了 `dist` 之类 | 改成 `/` 重新部署 |
| 样式全丢、页面裸奔 | 用了绝对路径 `/assets/...` 又部署在子路径 | 本项目用的是相对路径，检查是否被改过 |
| 下载按钮跳到 404 | Release 里没有该文件 / 文件名不一致 / 勾了 prerelease | 用页面上的「复制」在浏览器里直接试，文件名逐字符对齐 |
| 点下载没反应 | 浏览器拦截新窗口 | 已加 `target="_blank"`，检查是否被广告拦截插件拦了 |
| 加速线路 502 / 521 / 超时 | 该公益代理挂了或在维护 | 换 `proxies` 里下一个前缀，或让用户点「GitHub 直连」 |
| 加速线路返回 404，直连正常 | 前缀没吃掉路径（少数代理要求 URL 编码） | 换 `ghfast.top` 试；或改用自建 Worker（见 4.6） |
| 下载的 APK 装不上/被提示损坏 | 代理截断或浏览器插件篡改 | 核对 SHA-256；换直连重新下载 |
| 版本号显示成 `v1.7.1` 之类 | 开了 `ui.useGithubApi`，而 Release 的 tag 与 App 版本不一致 | 关掉 `useGithubApi`，版本用 `app.version` 静态值（本项目即如此） |
| 版本号不更新 | GitHub API 被限流，或 `owner/repo` 填错 | 打开 `api.github.com/repos/dengmawen57-cmd/Aufe-Campus-App/releases/latest` 看返回；或直接改 `config.js` 静态值 |
| 页面显示旧内容 | 浏览器缓存 HTML | Ctrl+F5；确认 `_headers` 已生效 |
| 手机安装提示「解析包出错」 | APK 下载不完整 / 打包架构不匹配 | 校验 SHA-256；确认 `minSdk` 与机型匹配 |
| 绑定域名后 522/526 | DNS 未代理或证书未签发 | 确认橙色云开启、等证书 Active |
| GitHub Pages 上 `_headers` 不生效 | 那是 Cloudflare 特性 | 正常现象，不影响页面 |

---

## 13. 成本与合规

**免费额度（个人站点绰绰有余）**

| 服务 | 免费额度 |
| --- | --- |
| GitHub 仓库 | 私有/公开不限，单文件 100 MB，仓库建议 < 1 GB |
| GitHub Releases | 单文件 2 GB，总容量宽松 |
| Cloudflare Pages | 不限带宽与请求，每月 500 次构建，单文件 25 MiB，2 万个文件 |
| Cloudflare DNS/SSL | 免费 |
| GitHub Pages | 100 GB/月带宽，1 GB 站点 |

**几点提醒**

1. **APK 必须自己签名并长期保管 keystore**，丢了就无法给老用户发升级包。
2. **别把账号密码写进任何前端文件**。本项目所有凭据都在用户手机本地。
3. 站点已声明「与学校官方无关，仅供学习交流」，建议保留这句，避免被误认为官方系统。
4. 若以后要放**付费**或**收集个人信息**的功能，需自行评估合规要求；纯静态介绍页 + 免费下载不涉及。
5. 备用网盘（蓝奏云等）建议保留 —— GitHub 在国内偶发抽风，多一条通道少一堆私信。

---

## 14. 一页速查命令

```powershell
# 本地预览
cd D:\Download\campus-app-site; python -m http.server 8080

# 首次发布
git init -b main
git add .; git commit -m "init"
git remote add origin https://github.com/dengmawen57-cmd/Aufe-Campus-App.git
git push -u origin main

# 日常更新
git add .; git commit -m "docs: 更新文案"; git push

# 发新版本 APK（文件名固定，直链不变）
gh release create v1.21.0 ".\aufecampus.apk" --repo dengmawen57-cmd/Aufe-Campus-App --title "安财校园通 v1.21.0" --notes "更新说明"

# 校验部署后的响应头
curl -I https://aufecampus.pages.dev/assets/css/main.css

# 校验加速线路（看是否 200 + 正确 content-length）
curl.exe -I -L --max-time 20 "https://gh-proxy.com/https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/download/v1.7.1/-v1.20.0-release.apk"
```

部署完成后，建议把这一页（`DEPLOY.md`）留在仓库里 —— 半年后你会感谢现在的自己。
