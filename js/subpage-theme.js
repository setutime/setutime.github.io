/* 子页面主题与隐藏入口：
 * - 与首页共用 localStorage key: setutime_dark_mode（记忆/同步深浅色）
 * - 主题按钮放在标题栏内（非悬浮）
 * - 与首页一致：连续点击主题按钮 5 次打开隐藏入口弹窗，密码校验走同一 API
 */
(function () {
  var STORAGE_KEY = 'setutime_dark_mode';
  var HIDDEN_ENTRY_API = 'https://dl.setutime.top/api/hidden-entry/check';
  var HIDDEN_ENTRY_TRIGGER_WINDOW = 1500;
  var HIDDEN_ENTRY_TRIGGER_COUNT = 5;
  var OWNED_SITE_HOSTS = ['setutime.com', 'www.setutime.com', 'setutime.top', 'setu.mom', 'www.setu.mom'];
  var root = document.documentElement;
  var buttonId = 'darkModeToggle';

  var hiddenEntryTapTimes = [];
  var hiddenEntryBusy = false;
  var touchTapAt = 0;
  var touchTapTriggeredHidden = false;

  /* ---------------------------------------------------------------- 存储 */

  function readStored() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null;
    }
  }

  function writeStored(value) {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch (error) {
      /* localStorage 不可用时仅在当前页生效 */
    }
  }

  /* ---------------------------------------------------------------- 主题 */

  function getThemeColorMeta() {
    var meta = document.getElementById('meta-theme-color');
    if (!meta) {
      meta = document.createElement('meta');
      meta.id = 'meta-theme-color';
      meta.name = 'theme-color';
      document.head.appendChild(meta);
    }
    return meta;
  }

  function systemPrefersDark() {
    try {
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    } catch (error) {
      return false;
    }
  }

  function syncMetaThemeColor() {
    var isDark = root.classList.contains('dark-theme');
    getThemeColorMeta().setAttribute('content', isDark ? '#232323' : '#fafafa');
  }

  function applyTheme(isDark) {
    root.classList.toggle('dark-theme', !!isDark);
    syncMetaThemeColor();
    syncDownloadLinks(document);
  }

  function toggleTheme() {
    var next = !root.classList.contains('dark-theme');
    applyTheme(next);
    writeStored(next ? 'true' : 'false');
  }

  /* ---------------------------------------------------------------- 主题按钮 */

  function createToggleButton() {
    if (document.getElementById(buttonId)) return null;

    var button = document.createElement('button');
    button.type = 'button';
    button.id = buttonId;
    button.className = 'dark-mode-toggle';
    button.title = '切换主题';
    button.setAttribute('aria-label', '切换深浅色主题');
    button.innerHTML =
      '<svg class="sun-icon" viewBox="0 0 24 24" aria-hidden="true">' +
        '<circle cx="12" cy="12" r="5"></circle>' +
        '<line x1="12" y1="1" x2="12" y2="3"></line>' +
        '<line x1="12" y1="21" x2="12" y2="23"></line>' +
        '<line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>' +
        '<line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>' +
        '<line x1="1" y1="12" x2="3" y2="12"></line>' +
        '<line x1="21" y1="12" x2="23" y2="12"></line>' +
        '<line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>' +
        '<line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>' +
      '</svg>' +
      '<svg class="moon-icon" viewBox="0 0 24 24" aria-hidden="true">' +
        '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>' +
      '</svg>';

    button.addEventListener('pointerdown', function (event) {
      if (!event.pointerType || event.pointerType === 'mouse') return;
      if (event.button !== 0) return;
      touchTapAt = Date.now();
      touchTapTriggeredHidden = registerHiddenEntryTap();
    });

    button.addEventListener('click', function () {
      if (touchTapAt && Date.now() - touchTapAt <= 1200) {
        var triggeredHidden = touchTapTriggeredHidden;
        touchTapAt = 0;
        touchTapTriggeredHidden = false;
        if (triggeredHidden) return;
        toggleTheme();
        return;
      }
      if (registerHiddenEntryTap()) return;
      toggleTheme();
    });

    /* 按钮跟随标题栏，不悬浮在页面之上 */
    var host = document.querySelector('.header') || document.querySelector('.container') || document.body;
    host.appendChild(button);
    return button;
  }

  /* ---------------------------------------------------------------- 隐藏入口 */

  function registerHiddenEntryTap() {
    var now = Date.now();
    hiddenEntryTapTimes = hiddenEntryTapTimes.filter(function (time) {
      return now - time <= HIDDEN_ENTRY_TRIGGER_WINDOW;
    });
    hiddenEntryTapTimes.push(now);
    if (hiddenEntryTapTimes.length >= HIDDEN_ENTRY_TRIGGER_COUNT) {
      hiddenEntryTapTimes = [];
      openHiddenEntryDialog();
      return true;
    }
    return false;
  }

  function ensureHiddenEntryDialog() {
    if (document.getElementById('hiddenEntryOverlay')) return;

    var overlay = document.createElement('div');
    overlay.className = 'hidden-entry-overlay';
    overlay.id = 'hiddenEntryOverlay';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML =
      '<form class="hidden-entry-dialog" id="hiddenEntryForm" role="dialog" aria-modal="true" aria-labelledby="hiddenEntryTitle">' +
        '<div class="hidden-entry-top">' +
          '<h2 class="hidden-entry-title" id="hiddenEntryTitle">隐藏入口</h2>' +
          '<button type="button" class="hidden-entry-close" id="hiddenEntryClose" aria-label="关闭">' +
            '<svg viewBox="0 0 24 24" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line></svg>' +
          '</button>' +
        '</div>' +
        '<input type="password" class="hidden-entry-input" id="hiddenEntryInput" autocomplete="off" inputmode="numeric" placeholder="输入本期密码" aria-label="本期密码">' +
        '<div class="hidden-entry-error" id="hiddenEntryError" role="alert"></div>' +
        '<button type="submit" class="hidden-entry-submit" id="hiddenEntrySubmit">进入</button>' +
      '</form>';

    document.body.appendChild(overlay);
    overlay.inert = true;

    overlay.addEventListener('keydown', function (event) {
      if (event.key !== 'Tab') return;
      var focusables = Array.prototype.slice
        .call(overlay.querySelectorAll('button:not([disabled]), input:not([disabled])'))
        .filter(function (node) {
          return node.offsetParent !== null || node === document.activeElement;
        });
      if (!focusables.length) return;
      var first = focusables[0];
      var last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
    /* 与首页一致：点击遮罩空白处不关闭，仅关闭按钮或 Esc 关闭 */
    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') return;
      closeHiddenEntryDialog();
    });

    document.getElementById('hiddenEntryClose').addEventListener('click', closeHiddenEntryDialog);
    document.getElementById('hiddenEntryForm').addEventListener('submit', submitHiddenEntry);
  }

  function openHiddenEntryDialog() {
    ensureHiddenEntryDialog();
    var overlay = document.getElementById('hiddenEntryOverlay');
    var input = document.getElementById('hiddenEntryInput');
    var error = document.getElementById('hiddenEntryError');
    var submit = document.getElementById('hiddenEntrySubmit');
    if (!overlay || !input) return;

    hiddenEntryBusy = false;
    input.value = '';
    if (error) error.textContent = '';
    if (submit) {
      submit.disabled = false;
      submit.textContent = '进入';
    }
    overlay.inert = false;
    overlay.classList.add('active');
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('dialog-open');
    window.setTimeout(function () {
      input.focus();
    }, 80);
  }

  function closeHiddenEntryDialog() {
    var overlay = document.getElementById('hiddenEntryOverlay');
    if (!overlay || !overlay.classList.contains('active')) return;
    overlay.classList.remove('active');
    overlay.setAttribute('aria-hidden', 'true');
    overlay.inert = true;
    document.body.classList.remove('dialog-open');
    var button = document.getElementById(buttonId);
    if (button && typeof button.focus === 'function') {
      try {
        button.focus({ preventScroll: true });
      } catch (error) {
        button.focus();
      }
    }
  }

  function isOwnedSiteHost(hostname) {
    return OWNED_SITE_HOSTS.indexOf(String(hostname || '').toLowerCase()) !== -1;
  }

  function resolveHiddenEntryUrl(value) {
    var raw = String(value || '').trim();
    if (!raw) return '';
    if (raw.charAt(0) === '/') return window.location.origin + raw;
    try {
      var target = new URL(raw);
      if (target.protocol !== 'http:' && target.protocol !== 'https:') return '';
      if (isOwnedSiteHost(target.hostname)) {
        return window.location.origin + target.pathname + target.search + target.hash;
      }
      return target.href;
    } catch (error) {
      return window.location.origin + '/' + raw.replace(/^\/+/, '');
    }
  }

  function resetHiddenEntrySubmit() {
    hiddenEntryBusy = false;
    var submit = document.getElementById('hiddenEntrySubmit');
    if (submit) {
      submit.disabled = false;
      submit.textContent = '进入';
    }
  }

  function submitHiddenEntry(event) {
    event.preventDefault();
    if (hiddenEntryBusy) return;

    var input = document.getElementById('hiddenEntryInput');
    var error = document.getElementById('hiddenEntryError');
    var submit = document.getElementById('hiddenEntrySubmit');
    var code = input ? input.value.trim() : '';
    if (!code) {
      if (error) error.textContent = '请输入本期密码';
      return;
    }

    hiddenEntryBusy = true;
    if (error) error.textContent = '';
    if (submit) {
      submit.disabled = true;
      submit.textContent = '验证中...';
    }

    var query = new URLSearchParams({ code: code, siteOrigin: window.location.origin });

    fetch(HIDDEN_ENTRY_API + '?' + query.toString(), {
      method: 'GET',
      cache: 'no-store',
      referrerPolicy: 'no-referrer'
    })
      .then(function (response) {
        return response.json();
      })
      .then(function (data) {
        if (data && data.success && data.url) {
          var targetUrl = resolveHiddenEntryUrl(data.url);
          if (targetUrl) {
            window.location.href = targetUrl;
            return;
          }
        }
        if (error) error.textContent = data && data.msg ? data.msg : '入口密码不正确';
        resetHiddenEntrySubmit();
      })
      .catch(function () {
        if (error) error.textContent = '网络异常，请稍后重试';
        resetHiddenEntrySubmit();
      });
  }

  /* ---------------------------------------------------------------- 下载页主题传递 */

  /* 下载页在独立域名（dl.setutime.top），跨域读不到本页 localStorage，
     跳转前把当前深浅色写进链接的 theme 参数，下载页再据此跟随主题。 */
  var DOWNLOAD_THEME_HOSTS = ['dl.setutime.top', 'dl.setutime.com'];

  function isDownloadThemeHost(hostname) {
    return DOWNLOAD_THEME_HOSTS.indexOf(String(hostname || '').toLowerCase()) !== -1;
  }

  function decorateDownloadLink(anchor) {
    if (!anchor || !anchor.getAttribute) return;
    var rawHref = anchor.getAttribute('href');
    if (!rawHref || rawHref.charAt(0) === '#') return;
    var target;
    try {
      target = new URL(anchor.href || rawHref, window.location.href);
    } catch (error) {
      return;
    }
    if (!isDownloadThemeHost(target.hostname)) return;
    var nextTheme = root.classList.contains('dark-theme') ? 'dark' : 'light';
    if (target.searchParams.get('theme') === nextTheme) return;
    target.searchParams.set('theme', nextTheme);
    anchor.setAttribute('href', target.href);
  }

  function syncDownloadLinks(scope) {
    var list = (scope || document).querySelectorAll('a[href]');
    for (var i = 0; i < list.length; i++) decorateDownloadLink(list[i]);
  }

  function findLinkFromEvent(event) {
    var node = event.target;
    while (node && node !== document) {
      if (node.tagName && String(node.tagName).toLowerCase() === 'a') return node;
      node = node.parentNode;
    }
    return null;
  }

  function watchDownloadLinks() {
    syncDownloadLinks(document);
    /* 捕获阶段处理点击/中键点击：即使链接 href 是内联脚本稍后才写入的，也能在跳转前补上 theme */
    document.addEventListener('click', function (event) {
      decorateDownloadLink(findLinkFromEvent(event));
    }, true);
    document.addEventListener('auxclick', function (event) {
      decorateDownloadLink(findLinkFromEvent(event));
    }, true);
    window.addEventListener('load', function () {
      syncDownloadLinks(document);
    });
    window.addEventListener('pageshow', function () {
      syncDownloadLinks(document);
    });
    window.setTimeout(function () {
      syncDownloadLinks(document);
    }, 1200);
    if (typeof MutationObserver === 'function') {
      var observer = new MutationObserver(function (mutations) {
        for (var i = 0; i < mutations.length; i++) {
          var mutation = mutations[i];
          if (mutation.type === 'attributes') {
            decorateDownloadLink(mutation.target);
            continue;
          }
          for (var j = 0; j < mutation.addedNodes.length; j++) {
            var added = mutation.addedNodes[j];
            if (!added || added.nodeType !== 1) continue;
            if (added.tagName && String(added.tagName).toLowerCase() === 'a') decorateDownloadLink(added);
            if (added.querySelectorAll) syncDownloadLinks(added);
          }
        }
      });
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['href']
      });
    }
  }

  /* ---------------------------------------------------------------- 同步 */

  function watchStorageSync() {
    window.addEventListener('storage', function (event) {
      if (event.key !== STORAGE_KEY) return;
      if (event.newValue === null) {
        applyTheme(systemPrefersDark());
        return;
      }
      applyTheme(event.newValue === 'true');
    });
  }

  function watchSystemTheme() {
    try {
      var media = window.matchMedia('(prefers-color-scheme: dark)');
      if (!media.addEventListener) return;
      media.addEventListener('change', function (event) {
        if (readStored() !== null) return;
        applyTheme(event.matches);
      });
    } catch (error) {
      /* ignore */
    }
  }

  function init() {
    /* theme-init.js 已在首帧前加好 dark-theme，这里只做兜底 */
    var stored = readStored();
    if (stored === 'true' || (stored === null && systemPrefersDark())) {
      root.classList.add('dark-theme');
    } else {
      root.classList.remove('dark-theme');
    }
    syncMetaThemeColor();
    createToggleButton();
    watchStorageSync();
    watchSystemTheme();
    watchDownloadLinks();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
