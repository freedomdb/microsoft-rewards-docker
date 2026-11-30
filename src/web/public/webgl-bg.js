/**
 * 朴素模式（2026-11-30 定版）：WebGL2 动态液态背景已去掉，不再创建 canvas、不再跑渲染循环。
 * 仅保留同名空接口，兼容 app.js 里对 window.LiquidBg 的调用。
 */
(function () {
  'use strict';

  const noop = () => {};
  window.LiquidBg = {
    init: noop,
    destroy: noop,
    setEnabled: noop,
    setStyle: noop,
    setTheme: noop,
    setSpeed: noop,
    setNoise: noop,
    setTurbulence: noop
  };
})();
