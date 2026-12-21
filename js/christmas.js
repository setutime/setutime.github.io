/*
 * 首页圣诞雪花
 * - 只在页眉装饰层内生成少量雪花（桌面 18、中屏 14、平板 10、手机 8），避免增加页面负担
 * - 纯 CSS 动画驱动；窗口缩放防抖后按断点刷新数量，减少动态效果时不生成
 * - 不监听滚动，不参与任何交互与布局
 */
(function () {
  'use strict';

  var layer = document.getElementById('christmasSnow');
  if (!layer) return;

  var root = document.documentElement;
  var motionQuery = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var lastCount = -1;
  var resizeTimer = 0;

  function getCount() {
    var width = window.innerWidth || root.clientWidth || 1024;
    if (width < 600) return 8;
    if (width < 900) return 10;
    if (width < 1200) return 14;
    return 18;
  }

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function createSnow() {
    if (motionQuery && motionQuery.matches) {
      layer.textContent = '';
      lastCount = 0;
      return;
    }

    var count = getCount();
    if (count === lastCount) return;
    lastCount = count;

    var flakeCount = Math.ceil(count / 3);
    var flakeIndex = 0;
    var fragment = document.createDocumentFragment();

    for (var i = 0; i < count; i++) {
      var isFlake = i % 3 === 0;
      var size = isFlake ? rand(8.5, 12.5) : rand(2.6, 5.8);
      var duration = isFlake ? rand(13, 21) : rand(9, 17);
      var x;

      if (isFlake) {
        // 六角雪花均匀铺开，避免集中在某一侧
        x = 12 + flakeIndex * (76 / Math.max(1, flakeCount - 1)) + rand(-4, 4);
        flakeIndex += 1;
      } else {
        x = rand(1, 99);
      }

      var item = document.createElement('i');
      item.className = 'xmas-snow-item' + (isFlake ? ' is-flake' : '');
      item.style.cssText = [
        '--x:' + Math.min(98, Math.max(2, x)).toFixed(1) + '%',
        '--s:' + size.toFixed(1) + 'px',
        '--o:' + (isFlake ? rand(0.5, 0.74) : rand(0.36, 0.68)).toFixed(2),
        '--dur:' + duration.toFixed(1) + 's',
        '--delay:-' + rand(0, duration).toFixed(1) + 's',
        '--dx:' + rand(-2.5, 5).toFixed(1) + 'vw',
        '--turn:' + (isFlake ? (Math.random() < 0.5 ? -160 : 160) : 0) + 'deg'
      ].join(';');
      fragment.appendChild(item);
    }

    layer.textContent = '';
    layer.appendChild(fragment);
  }

  createSnow();

  window.addEventListener('resize', function () {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(createSnow, 200);
  }, { passive: true });

  if (motionQuery) {
    var handleMotionChange = function () {
      lastCount = -1;
      createSnow();
    };
    if (motionQuery.addEventListener) motionQuery.addEventListener('change', handleMotionChange);
    else if (motionQuery.addListener) motionQuery.addListener(handleMotionChange);
  }

  var syncPaused = function () {
    root.classList.toggle('xmas-paused', document.hidden);
  };
  syncPaused();
  document.addEventListener('visibilitychange', syncPaused);
})();
