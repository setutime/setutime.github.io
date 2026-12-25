/*
 * 首页进入弹窗广告交互
 * - 每次加载/刷新都显示；点击右上角关闭按钮仅隐藏当前弹层，不做任何持久化
 */
(function () {
  'use strict';

  var overlay = document.getElementById('promoOverlay');
  if (!overlay) return;

  // 默认进入页面即弹出（首页）；data-trigger="scroll-mid" 时改为滚动到页面中部弹出一次
  var triggerMode = overlay.getAttribute('data-trigger') || 'auto';
  var isScrollTrigger = triggerMode === 'scroll-mid';
  var promoOpened = false;
  var scrollTicking = false;

  var dialog = overlay.querySelector('.promo-dialog');
  var closeBtn = document.getElementById('promoClose');
  var imageBtn = document.getElementById('promoImageBtn');
  var promoImage = imageBtn ? imageBtn.querySelector('img') : null;
  var toast = document.getElementById('promoToast');

  var ALIPAY_TEXT = 'I:/NShnY7A52Qp 或复值此消息打开zhi怤寳，尽享优惠，天天等你拿  i:/3 ZH6530 $150';
  var ALIPAY_WEB_URL = 'https://www.alipay.com/';
  var toastTimer = 0;

  function isAlipayMobile() {
    var ua = navigator.userAgent || '';
    if (/Android|iPhone|iPad|iPod|Mobile|HarmonyOS/i.test(ua)) return true;
    return navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  }

  function closePromo() {
    if (overlay.hidden) return;
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('dialog-open');
    if (toast) toast.classList.remove('show');
  }

  function showPromo() {
    promoOpened = true;
    overlay.hidden = false;
    overlay.setAttribute('aria-hidden', 'false');
    document.body.classList.add('dialog-open');
    if (toast) toast.classList.remove('show');
    if (!dialog) return;
    try {
      dialog.focus({ preventScroll: true });
    } catch (error) {
      dialog.focus();
    }
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.classList.remove('show');
    }, 2600);
  }

  function fallbackCopy(text) {
    var textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    textarea.style.fontSize = '16px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);

    var copied = false;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    document.body.removeChild(textarea);

    if (dialog && !overlay.hidden) {
      try {
        dialog.focus({ preventScroll: true });
      } catch (error2) {
        dialog.focus();
      }
    }
    return copied;
  }

  function copyText(text) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function' && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () {
        return true;
      }).catch(function () {
        return fallbackCopy(text);
      });
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function openAlipayOnMobile() {
    var fallbackTimer = 0;
    var onVisibilityChange = function () {
      if (!document.hidden) return;
      window.clearTimeout(fallbackTimer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    fallbackTimer = window.setTimeout(function () {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (!document.hidden) window.location.href = ALIPAY_WEB_URL;
    }, 1600);

    window.location.href = 'alipays://platformapi/startapp';
  }

  function openAlipay() {
    if (isAlipayMobile()) {
      openAlipayOnMobile();
      return;
    }

    var win = window.open(ALIPAY_WEB_URL, '_blank');
    if (win) {
      try {
        win.opener = null;
      } catch (error) {
        // 忽略跨域 opener 限制
      }
    } else {
      window.location.href = ALIPAY_WEB_URL;
    }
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

  if (isScrollTrigger) {
    overlay.hidden = true;
    overlay.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('dialog-open');
    window.addEventListener('scroll', handleScrollTrigger, { passive: true });
    window.addEventListener('resize', handleScrollTrigger, { passive: true });
    // 若浏览器恢复了滚动位置且已在中部，直接弹出
    handleScrollTrigger();
  } else {
    document.body.classList.add('dialog-open');
    overlay.setAttribute('aria-hidden', 'false');

    if (dialog) {
      try {
        dialog.focus({ preventScroll: true });
      } catch (error) {
        dialog.focus();
      }
    }
  }

  if (closeBtn) closeBtn.addEventListener('click', closePromo);

  // 从浏览器前进/后退缓存恢复页面时，也按“重新进入”处理，再次弹出（仅默认模式）
  window.addEventListener('pageshow', function (event) {
    if (event.persisted && !isScrollTrigger) showPromo();
  });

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

  if (promoImage) {
    promoImage.addEventListener('error', function onPromoImageError() {
      promoImage.removeEventListener('error', onPromoImageError);
      promoImage.src = '/img/alipay-redpacket.png';
    });
    if (promoImage.complete && promoImage.naturalWidth === 0) {
      promoImage.src = '/img/alipay-redpacket.png';
    }
  }

  if (imageBtn) {
    imageBtn.addEventListener('click', function () {
      copyText(ALIPAY_TEXT).then(function (copied) {
        showToast(copied ? '口令已复制，正在打开支付宝…' : '口令复制失败，请手动复制口令');
        // 必须等待复制流程完成后再唤起或跳转支付宝
        openAlipay();
      });
    });
  }
})();
