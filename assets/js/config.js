/* =========================================================
   SITE_CONFIG —— 全站唯一需要改的配置文件
   改完保存，刷新页面即生效；不需要任何构建工具。
   ========================================================= */
window.SITE_CONFIG = {
  /* ---------- 1. 应用基本信息 ---------- */
  app: {
    name: "安财校园通",
    nameEn: "AUFÉ CAMPUS APP",
    version: "1.20.0",          // 静态兜底版本号（API 取不到时显示）
    updated: "2026-12-01",      // 静态兜底更新日期
    size: "约 15.2 MB",         // 静态兜底体积（Release 实际 15,934,851 字节）
    minAndroid: "Android 7.0+（minSdk 24）",
    tech: "Kotlin · Jetpack Compose · Material 3",
    apkName: "-v1.20.0-release.apk",  // Release 里的 APK 文件名（用于拼永久直链）
    fileHash: "",               // 可选：APK 的 SHA-256，填了就会显示在下载说明里
    author: "26 信工 1 班",
    email: "1964689817@qq.com"
  },

  /* ---------- 2. GitHub 仓库 ---------- */
  /* 目前 tag 与文件版本对不上（tag=v1.7.1、文件=-v1.20.0-release.apk），
     所以关掉了 API 自动读取，版本号/日期用上面的静态值，避免页面显示成 v1.7.1。
     以后把 tag 规范成 v1.20.0、文件名固定成 aufecampus.apk，
     再把 ui.useGithubApi 改成 true，就能自动同步版本/体积/日期。       */
  github: {
    owner: "dengmawen57-cmd",
    repo: "Aufe-Campus-App",
    assetPattern: "\\.apk$"
  },

  /* ---------- 3. 下载线路（只保 GitHub，无网盘） ---------- */
  download: {
    /* GitHub Release 永久直链（当前 1.20.0 的实际地址，已实测 200 / 15.2 MB） */
    releaseUrl: "https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases/download/v1.7.1/-v1.20.0-release.apk",

    /* 加速前缀：请求时把上面的 GitHub 链接整个拼到前缀后面
       实测 https://gh-proxy.com/<GitHub链接> 返回 200。
       想「只留直连」就把本数组清空，并把下面 preferred 改成 "direct"。 */
    proxies: [
      { name: "gh-proxy", prefix: "https://gh-proxy.com/" },
      { name: "ghfast",   prefix: "https://ghfast.top/" }
    ],
    preferred: "proxy",          // 主按钮线路：proxy / direct
    proxyNote: "经 gh-proxy 中转的仍是同一个 GitHub 文件，失败请切直连",

    /* 网盘已按需求移除，留空则页面不显示这一行 */
    lanzouUrl: "",
    lanzouNote: "",
    password: "",

    /* 第二镜像（可选）：Cloudflare R2 / 自建反代，留空则不显示 */
    mirrorUrl: "",
    mirrorNote: ""
  },

  /* ---------- 4. 页面外链 ---------- */
  links: {
    repo: "https://github.com/dengmawen57-cmd/Aufe-Campus-App",
    issues: "https://github.com/dengmawen57-cmd/Aufe-Campus-App/issues",
    releases: "https://github.com/dengmawen57-cmd/Aufe-Campus-App/releases"
  },

  /* ---------- 5. 更新日志（页面自动渲染成时间线，最新的放最前面） ---------- */
  changelog: [
    {
      version: "1.20.0",
      date: "2026-12-01",
      items: [
        "新增「注册团队」完整申报表单：批次、主题、学院、省市两级联动，模板项随学校后台现拉",
        "申报支持暂存（DoAdd）→ 改稿（DoUpdate）→ 提交（DoSubmit）→ 删除（DoDelete）全流程",
        "学生组织详情新增「申请加入 / 退出组织」，提交后按钮锁定，避免重复提交",
        "修正分段标签：原「全部团队」实际返回的是本人申报，改名为「我的申报」",
        "修复从表单返回后列表不刷新的问题（监听 ON_RESUME 静默刷新）",
        "已提交的申报进入即只读，顶部说明原因，不再让用户白点"
      ]
    },
    {
      version: "1.19.0",
      date: "2026-11-29",
      items: [
        "第二课堂八个入口全部补齐：实践团队、学生组织、活动、荣誉等",
        "统一入口卡片与返回栈，原生页面实现，不拉起第二课堂 App",
        "列表页支持下拉刷新与空状态提示"
      ]
    },
    {
      version: "1.14.1",
      date: "2026-11-28",
      items: [
        "一卡通余额改为独立通道加载，进入页面约 0.1 秒即可见",
        "修复选课提交后已选列表偶发不刷新的问题",
        "桌面小部件支持手动实时刷新余额",
        "优化深色状态栏下的一卡通明细对比度"
      ]
    },
    {
      version: "1.14.0",
      date: "2026-11-12",
      items: [
        "新增「培养方案」页面：总学分 / 总课时 / 课组进度可视化",
        "课表支持第 1~20 周切换，今日列自动高亮",
        "上课提醒新增 5 / 10 分钟档位，重启后自动恢复"
      ]
    },
    {
      version: "1.13.2",
      date: "2026-10-27",
      items: [
        "Cookie 按子域分桶存储，修复一卡通会话覆盖教务会话导致的接口报错",
        "会话心跳改为 4 分钟，勾选记住密码后可后台静默重登",
        "登录进度条细化为 VPN → CAS → 教务 / 爱安财 四步"
      ]
    },
    {
      version: "1.13.0",
      date: "2026-10-09",
      items: [
        "新增第二课堂成绩单：总分、评定、学分明细与获奖信息",
        "成绩页支持按学期分组与分页加载",
        "修复部分机型电费页三级下拉回退异常"
      ]
    }
  ],

  /* ---------- 6. 其它 ---------- */
  ui: {
    /* 站点部署后的正式域名，用于分享卡片与 sitemap 对照，可留空 */
    siteUrl: "",
    /* 是否在页面加载时请求 GitHub API 读取最新版本
       当前 tag=v1.7.1 与 App 版本 1.20.0 不一致，开着会把页面显示成 v1.7.1，
       所以先关掉；tag 规范后改回 true 即可自动同步。 */
    useGithubApi: false
  }
};
