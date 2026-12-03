/* =========================================================
   安财校园通 · 站点脚本
   纯原生 JS，无依赖、无构建。所有可配置项都在 config.js。
   ========================================================= */
(function () {
  "use strict";

  var CFG = window.SITE_CONFIG || {};
  var app = CFG.app || {};
  var gh = CFG.github || {};
  var dl = CFG.download || {};
  var api = CFG.ui || {};

  var $ = function (sel, ctx) { return (ctx || document).querySelector(sel); };
  var $$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || document).querySelectorAll(sel)); };

  /* ---------------- 轻提示 ---------------- */
  var toastEl = $("#toast");
  var toastTimer = null;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2600);
  }

  /* ---------------- 工具 ---------------- */
  function fmtSize(bytes) {
    if (!bytes && bytes !== 0) return "";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(0) + " KB";
    return (bytes / 1024 / 1024).toFixed(1) + " MB";
  }
  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function pad(n) { return n < 10 ? "0" + n : "" + n; }
  function vTag(v) { return !v ? "" : (/^v/i.test(v) ? v : "v" + v); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function hostOf(url) {
    try { return new URL(url, location.href).host; } catch (e) { return url; }
  }

  /* ---------------- 1. 静态配置回填 ---------------- */
  function applyStatic() {
    $$("[data-app-name]").forEach(function (el) { el.textContent = app.name || ""; });
    $$("[data-app-name-en]").forEach(function (el) { el.textContent = app.nameEn || ""; });
    $$("[data-version]").forEach(function (el) { el.textContent = vTag(app.version); });
    $$("[data-updated]").forEach(function (el) { el.textContent = app.updated || ""; });
    $$("[data-size]").forEach(function (el) { el.textContent = app.size || ""; });
    $$("[data-min-android]").forEach(function (el) { el.textContent = app.minAndroid || ""; });
    $$("[data-tech]").forEach(function (el) { el.textContent = app.tech || ""; });
    $$("[data-author]").forEach(function (el) { el.textContent = app.author || ""; });

    if (app.email) {
      $$("[data-email-text]").forEach(function (el) { el.textContent = app.email; });
      $$("[data-email-link]").forEach(function (el) { el.href = "mailto:" + app.email; });
    }

    var links = CFG.links || {};
    ["repo", "issues", "releases"].forEach(function (k) {
      var els = $$("[data-link-" + k + "]");
      if (!els.length) return;
      if (!links[k]) { els.forEach(function (el) { el.hidden = true; }); return; }
      els.forEach(function (el) {
        el.href = links[k];
        el.target = "_blank";
        el.rel = "noopener noreferrer";
        el.hidden = false;
      });
    });

    if (app.fileHash) {
      $$("[data-hash]").forEach(function (el) { el.textContent = app.fileHash; });
      $$("[data-hash-wrap]").forEach(function (el) { el.hidden = false; });
    }

    if (dl.password) {
      $$("[data-password]").forEach(function (el) { el.textContent = dl.password; });
    }

    // 代理前缀名称 / 域名，用于线路说明
    var p0 = (dl.proxies || [])[0];
    if (p0) {
      $$("[data-proxy-name]").forEach(function (el) { el.textContent = p0.name || "加速"; });
      $$("[data-proxy-host]").forEach(function (el) { el.textContent = hostOf(p0.prefix); });
      $$("[data-proxy-count]").forEach(function (el) { el.textContent = (dl.proxies || []).length; });
    }

    if (dl.mirrorUrl) {
      $$("[data-mirror-wrap]").forEach(function (el) { el.hidden = false; });
      $$("[data-mirror-note]").forEach(function (el) { el.textContent = dl.mirrorNote || "镜像"; });
      $$("[data-mirror-route]").forEach(function (el) { el.hidden = false; });
    }

    var y = $("#year");
    if (y) y.textContent = new Date().getFullYear();
  }

  /* ---------------- 2. 下载线路 ---------------- */
  var releaseState = { url: "", version: "", size: "", date: "", asset: "" };

  function isGithubUrl(u) {
    return /^https?:\/\/(github\.com|raw\.githubusercontent\.com|codeload\.github\.com)\//i.test(u || "");
  }

  function guessReleaseUrl() {
    if (dl.releaseUrl) return dl.releaseUrl;
    if (gh.owner && gh.repo) {
      return "https://github.com/" + gh.owner + "/" + gh.repo +
             "/releases/latest/download/" + (app.apkName || "app.apk");
    }
    return "";
  }

  function directUrl() {
    return releaseState.url || guessReleaseUrl();
  }

  function proxyUrl() {
    var base = directUrl();
    if (!isGithubUrl(base)) return "";
    var list = dl.proxies || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].prefix) return list[i].prefix + base;
    }
    return "";
  }

  function channelUrl(ch) {
    switch (ch) {
      case "direct": return directUrl();
      case "lanzou": return dl.lanzouUrl || "";
      case "mirror": return dl.mirrorUrl || "";
      case "proxy":
      default: return proxyUrl();
    }
  }

  function preferredChannel() {
    return dl.preferred || "proxy";
  }

  function applyDownloadLinks() {
    $$("[data-download]").forEach(function (el) {
      var ch = el.dataset.channel;
      var url = ch ? channelUrl(ch) : channelUrl(preferredChannel());
      if (!url) {
        // 该线路没配置（还没填 github.owner/repo）：标灰禁用，不制造死链
        if (ch) {
          el.classList.add("is-out");
          el.setAttribute("aria-disabled", "true");
          el.removeAttribute("href");
          el.dataset.unset = "1";
        }
        return;
      }
      el.classList.remove("is-out");
      el.removeAttribute("aria-disabled");
      el.href = url;
      if (/^https?:/i.test(url)) {
        el.target = "_blank";
        el.rel = "noopener noreferrer";
      }
    });

    $$("[data-download-label]").forEach(function (el) {
      var ch = el.dataset.channel || preferredChannel();
      if (!channelUrl(ch)) return;                 // 线路未配置时保留 HTML 原文案
      var prefix = ch === "proxy" ? "加速下载 APK" : (ch === "lanzou" ? "网盘下载" : "下载 APK");
      var ver = releaseState.version || app.version;
      el.textContent = ver ? prefix + " " + vTag(ver) : prefix;
    });

    $$("[data-copy-channel]").forEach(function (el) {
      var ch = el.dataset.copyChannel || preferredChannel();
      el.dataset.copy = channelUrl(ch);
      el.dataset.copyName = el.dataset.copyChannelName || "";
      el.classList.toggle("is-out", !el.dataset.copy);
    });

    $$("[data-direct-url]").forEach(function (el) {
      var u = directUrl();
      if (u) el.textContent = u;
    });
    $$("[data-proxy-url]").forEach(function (el) {
      var u = proxyUrl();
      if (u) el.textContent = u;
    });
  }

  /* ---------------- 3. GitHub Release ---------------- */
  function readCache(key, ttl) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      if (!obj || !obj.t || Date.now() - obj.t > ttl) return null;
      return obj.d;
    } catch (e) { return null; }
  }
  function writeCache(key, data) {
    try { localStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch (e) {}
  }

  function pickAsset(assets) {
    if (!assets || !assets.length) return null;
    var pattern = gh.assetPattern;
    if (pattern) {
      try {
        var re = new RegExp(pattern, "i");
        var hit = assets.filter(function (a) { return re.test(a.name || ""); });
        if (hit.length) {
          hit.sort(function (a, b) { return (b.size || 0) - (a.size || 0); });
          return hit[0];
        }
      } catch (e) {}
    }
    return assets[0];
  }

  function loadRelease() {
    if (!api.useGithubApi || !gh.owner || !gh.repo) return Promise.resolve(null);
    var key = "ghrel:" + gh.owner + "/" + gh.repo;
    var cached = readCache(key, 10 * 60 * 1000);
    if (cached) return Promise.resolve(cached);

    var url = "https://api.github.com/repos/" + gh.owner + "/" + gh.repo + "/releases/latest";
    return fetch(url, { headers: { Accept: "application/vnd.github+json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        return res.json();
      })
      .then(function (data) {
        var asset = pickAsset(data.assets);
        var info = {
          version: (data.tag_name || "").replace(/^v/i, ""),
          date: fmtDate(data.published_at),
          size: asset ? fmtSize(asset.size) : "",
          url: asset ? asset.browser_download_url : "",
          asset: asset ? asset.name : "",
          tag: data.tag_name || ""
        };
        writeCache(key, info);
        return info;
      })
      .catch(function () { return null; });
  }

  function applyRelease(info) {
    if (!info) return;
    releaseState = {
      url: info.url || "",
      version: info.version || "",
      size: info.size || "",
      date: info.date || "",
      asset: info.asset || ""
    };
    if (info.version) $$("[data-version]").forEach(function (el) { el.textContent = vTag(info.version); });
    if (info.size) $$("[data-size]").forEach(function (el) { el.textContent = "约 " + info.size; });
    if (info.date) $$("[data-updated]").forEach(function (el) { el.textContent = info.date; });
    applyDownloadLinks();
  }

  /* ---------------- 4. 更新日志渲染 ---------------- */
  function renderChangelog() {
    var host = $("#changelog-list");
    if (!host) return;
    var list = (CFG.changelog || []).slice();
    if (!list.length) {
      host.innerHTML = '<p style="text-align:center;color:#5B6B80">更新日志整理中。</p>';
      return;
    }
    host.innerHTML = list.map(function (item, i) {
      var cls = "release" + (i === 0 ? " latest" : "");
      var badge = i === 0 ? '<span class="badge green">最新</span>' : "";
      var items = (item.items || []).map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("");
      return (
        '<article class="' + cls + '">' +
          '<div class="release-head">' +
            "<b>" + esc(vTag(item.version)) + "</b>" + badge +
            '<time datetime="' + esc(item.date || "") + '">' + esc(item.date || "") + "</time>" +
          "</div>" +
          "<ul>" + items + "</ul>" +
        "</article>"
      );
    }).join("");
  }

  /* ---------------- 5. 复制链接 ---------------- */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;left:-9999px;top:0";
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
  }
  function wireCopy() {
    $$("[data-copy-channel], [data-copy-link]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var url = btn.dataset.copy || "";
        if (!url) { toast("这条线路还没配置，先填 config.js"); return; }
        var name = btn.dataset.copyName || "";
        copyText(url).then(function () {
          toast(name ? name + " 链接已复制" : "下载链接已复制到剪贴板");
        });
      });
    });
  }

  /* ---------------- 6. 下载按钮点击提示 ---------------- */
  function wireDownload() {
    $$("[data-download]").forEach(function (el) {
      el.addEventListener("click", function () {
        var ch = el.dataset.channel || preferredChannel();
        var msgs = {
          proxy: "正在打开加速线路" +
            ((dl.proxies || [])[0] ? "（" + (dl.proxies[0].name || "gh-proxy") + " 中转）" : ""),
          direct: "正在打开 GitHub 直连",
          lanzou: "正在打开备用网盘" + (dl.password ? "，提取码 " + dl.password : ""),
          mirror: "正在打开镜像线路"
        };
        toast(msgs[ch] || "正在打开下载");
      });
    });
  }

  /* ---------------- 7. 移动端菜单 ---------------- */
  function wireMenu() {
    var btn = $("#menu-toggle");
    var menu = $("#mobile-menu");
    if (!btn || !menu) return;
    btn.addEventListener("click", function () {
      var open = menu.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "关闭菜单" : "打开菜单");
    });
    $$("a", menu).forEach(function (a) {
      a.addEventListener("click", function () {
        menu.classList.remove("open");
        btn.setAttribute("aria-expanded", "false");
      });
    });
  }

  /* ---------------- 8. 滚动动画 / 导航高亮 / 回到顶部 ---------------- */
  function wireScrollFx() {
    var reveals = $$(".reveal");
    if ("IntersectionObserver" in window && reveals.length) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add("in");
            io.unobserve(en.target);
          }
        });
      }, { rootMargin: "0px 0px -12% 0px", threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
    } else {
      reveals.forEach(function (el) { el.classList.add("in"); });
    }

    var links = $$(".nav-links a[href^='#']");
    var sections = links.map(function (a) {
      return document.querySelector(a.getAttribute("href"));
    }).filter(Boolean);

    var toTop = $("#to-top");
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY || window.pageYOffset;
        if (toTop) toTop.classList.toggle("show", y > 620);

        var idx = -1;
        for (var i = 0; i < sections.length; i++) {
          if (sections[i].getBoundingClientRect().top <= 140) idx = i;
        }
        links.forEach(function (a, i) { a.classList.toggle("is-active", i === idx); });
        ticking = false;
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (toTop) {
      toTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
    }
  }

  /* ---------------- 9. 手机预览切换 ---------------- */
  function wirePhone() {
    var tabs = $$(".ptab");
    var screens = $$(".screen");
    var titles = { timetable: "安财校园通", card: "一卡通" };
    if (!tabs.length) return;
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        var key = tab.dataset.tab;
        tabs.forEach(function (t) {
          var on = t === tab;
          t.classList.toggle("is-active", on);
          t.setAttribute("aria-selected", on ? "true" : "false");
        });
        screens.forEach(function (s) {
          s.classList.toggle("is-active", s.dataset.screen === key);
        });
        var t = $(".phone-appbar b");
        if (t && titles[key]) t.textContent = titles[key];
      });
    });
  }

  /* ---------------- 10. 年份 ---------------- */
  function wireYear() {
    $$("[data-current-year]").forEach(function (el) {
      el.textContent = new Date().getFullYear();
    });
  }

  /* ---------------- 启动 ---------------- */
  function init() {
    applyStatic();
    renderChangelog();
    applyDownloadLinks();
    wireCopy();
    wireDownload();
    wireMenu();
    wireScrollFx();
    wirePhone();
    wireYear();

    loadRelease().then(function (info) {
      if (info) applyRelease(info);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
