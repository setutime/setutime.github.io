/*
 * 进入弹窗广告交互
 * - 每刷新 / 进入页面 3 次弹出一次（localStorage 记录访问次数）
 * - 点击右上角关闭按钮 / 按 Esc 仅隐藏当前弹层，不影响计数
 */
(function () {
  'use strict';

  var overlay = document.getElementById('promoOverlay');
  if (!overlay) return;

  var COUNT_KEY = 'setutime_promo_view_count';
  var SHOW_EVERY = 3;
  var LEGACY_TIME_KEY = 'setutime_promo_last_shown';

  // 默认进入页面即弹出（首页）；data-trigger="scroll-mid" 时改为滚动到页面中部弹出一次
  var triggerMode = overlay.getAttribute('data-trigger') || 'auto';
  var isScrollTrigger = triggerMode === 'scroll-mid';
  var promoOpened = false;
  var scrollTicking = false;

  var dialog = overlay.querySelector('.promo-dialog');
  var closeBtn = document.getElementById('promoClose');
  var promoFigureImg = document.getElementById('promoFigureImg');
  var PROMO_FIGURE_FALLBACK = '/img/newyear-2027.jpg';

  function readViewCount() {
    try {
      var raw = window.localStorage.getItem(COUNT_KEY);
      var count = raw ? parseInt(raw, 10) : 0;
      return isNaN(count) || count < 0 ? 0 : count;
    } catch (error) {
      return 0;
    }
  }

  function writeViewCount(count) {
    try {
      window.localStorage.setItem(COUNT_KEY, String(count));
    } catch (error) {
      // 隐私模式等场景无法写入时忽略，退化为每次进入都可弹出
    }
  }

  // 每次加载/刷新调用一次：累计到第 3 次返回 true 并清零计数
  function consumeShowSlot() {
    var count = readViewCount() + 1;
    if (count >= SHOW_EVERY) {
      writeViewCount(0);
      return true;
    }
    writeViewCount(count);
    return false;
  }

  function focusDialog() {
    if (!dialog) return;
    try {
      dialog.focus({ preventScroll: true });
    } catch (error) {
      dialog.focus();
    }
  }

  function closePromo() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('dialog-open');
  }

  function showPromo() {
    promoOpened = true;
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('dialog-open');
    focusDialog();
  }

  // 扫描进度：视口中心越过文档中点（滚动到页面中部）时触发一次
  function getScrollProgress() {
    var doc = document.documentElement;
    var body = document.body;
    var scrollTop = window.pageYOffset || doc.scrollTop || (body ? body.scrollTop : 0) || 0;
    var scrollHeight = Math.max(doc.scrollHeight, body ? body.scrollHeight : 0);
    var maxScroll = scrollHeight - window.innerHeight;
    if (maxScroll <= 0) return 0;
    return scrollTop / maxScroll;
  }

  function handleScrollTrigger() {
    if (promoOpened || scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(function () {
      scrollTicking = false;
      if (promoOpened) return;
      if (getScrollProgress() >= 0.5) {
        window.removeEventListener('scroll', handleScrollTrigger);
        window.removeEventListener('resize', handleScrollTrigger);
        showPromo();
      }
    });
  }

  // 清理旧版“3 小时冷却”留下的时间戳键
  try {
    window.localStorage.removeItem(LEGACY_TIME_KEY);
  } catch (error) {
    // 忽略不可用的存储
  }

  var shouldShowThisLoad = consumeShowSlot();

  if (isScrollTrigger) {
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('dialog-open');
    if (shouldShowThisLoad) {
      window.addEventListener('scroll', handleScrollTrigger, { passive: true });
      window.addEventListener('resize', handleScrollTrigger, { passive: true });
      // 若浏览器恢复了滚动位置且已在中部，直接弹出
      handleScrollTrigger();
    }
  } else if (shouldShowThisLoad) {
    showPromo();
  } else {
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('dialog-open');
  }

  if (closeBtn) closeBtn.addEventListener('click', closePromo);

  // 配图外链加载失败时自动回退到本地备用图片
  if (promoFigureImg) {
    promoFigureImg.addEventListener('error', function onPromoFigureError() {
      promoFigureImg.removeEventListener('error', onPromoFigureError);
      if (promoFigureImg.getAttribute('src') !== PROMO_FIGURE_FALLBACK) {
        promoFigureImg.src = PROMO_FIGURE_FALLBACK;
      }
    });
    if (promoFigureImg.complete && promoFigureImg.naturalWidth === 0) {
      promoFigureImg.src = PROMO_FIGURE_FALLBACK;
    }
  }

  document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape' && !overlay.hidden) {
      closePromo();
    }
  });

  overlay.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab') return;

    var focusable = overlay.querySelectorAll('button:not([disabled]), a[href]');
    if (!focusable.length) return;

    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    var active = document.activeElement;

    if (!overlay.contains(active)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
      return;
    }

    if (event.shiftKey) {
      if (active === first || active === dialog) {
        event.preventDefault();
        last.focus();
      }
    } else if (active === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
