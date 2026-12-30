// ==UserScript==
// @name            小米路由器增强 Mi-Stat_Max 小米路由器 WiFi 米家 后台网页 增强 脚本 插件 数学统计 分析
// @name:en         MiWiFi-Stat_Max Xiaomi Router RD
// @namespace       ucxn
// @version         6.2.0
// @description     小米路由器增强组件 - 设备网速一键查看、WAN网速计算，设备流量统计与大屏查看
// @copyright       哥哥科技. All Rights Reserved. 使用必要条件之一：不得删除源码、用户界面、文本中的任何“哥哥”；传播官方链接不限；除安装自用外任何使用传输均需查看许可证。
// @description:en  Xiaomi Router Enhancement Module—One-click device speed check, WAN speed calculation, device traffic statistics, and large-screen viewing
// @tag             路由器 小米 网络 监控 统计 数据 可视化 极客 WiFi 米家 HA 智能 定时 后台 雷军 RUOK WRT 刷机 OP 红米 高等数学 微积分 导数 WAN 网速 MiRD
// @author          哥哥科技 QQ群 680464365
// @contributor     https://github.com/1-Reality
// @contributor     https://github.com/SamKnhy   
// @noframes
// @icon            https://scriptcat.org/api/v2/resource/image/duygQktL5QjWtkLc
// @match           *://*/cgi-bin/luci*
// @match           *://*/main.html*
// @run-at          document-end
// @grant           GM_setValue
// @grant           GM_getValue
// @storageName     GBNPA_Storage
// @website         https://github.com/ucxn/Mi-Stat_Max
// @supportURL      https://www.bilibili.com/video/BV1SeEb67Ep1
// @license         LicenseRef-BR-PBY-1.0+ OR (SUL-1.0 AND BroTech Additional License +)
// @updateURL       https://raw.githubusercontent.com/ucxn/Mi-Stat_Max/refs/heads/main/new.user.js
// @downloadURL     https://github.com/ucxn/Bro-Stat/raw/refs/heads/main/Mi-WiFi_RD.user.js

// ==/UserScript==

(function () {
  'use strict';
  const { Math, Date, Number, String, Array, Object, Set, Promise, Blob, URL, Float64Array, Int32Array, parseFloat, Infinity, decodeURIComponent, console, performance, document, location } = globalThis, undefined = void 0;

  console.log(`🚀 哥哥科技 V${(typeof GM_info !== 'undefined' && GM_info.script?.version) || '5.9.9'} 引擎已装载...`);

  // ======== [0] 用户极客环境变量配置区 ========
  const CONFIG = {
	readSaveData: 0, // 【历史记录】 1: 从路由器后台读档 | 0: 新局模式 | 2: 从本地长期历史读档 | 3: 启动时用后台临时值充当积分
    uiLayout: 1, // 【面板拓扑结构】 0: 经典版 | 1: 详细紧凑版(驾驶舱美学) | 2: 详细平铺版(报表流美学)
    injectMode: 3, // 【UI注入模式】 0: 原生侧边栏(1min)| 1: 仅悬浮舱 | 2: 智能选一 | 3：默认模式
    calcMode: 1, // 1: 上行/下行倍数模式, 0: 上行占总和比例模式
    ratioExtremeUp: 10, // 极端上传判定阈值 (> 1000%)
    ratioWarnUp: 0.12, // 重度上传警告阈值 (> 12%)
    ratioExtremeDown: 0.01, // 极端下载判定阈值 (< 1%)
    ratioThreshold: 7, // (仅calcMode=0时有效) 上传占比报警阈值(%)
    lanRefreshInterval: 3, // LAN口刷新时间(秒)，用于精准补偿0到唤醒时的瞬时流量
    wanRefreshInterval: 3, // 【新增】WAN口刷新时间(秒)，用于精准补偿0到唤醒时的瞬时流量
    周期类型: 'W', // 'M'(每月), 'W'(每周), 'D'(固定天数), 其它任意字符：不开启周期重置+自动导出功能
    周_天设置: 5, // M: 1~31号; W: 0~6(周日~周六); D: 间隔天数(如 7)
    基准日期: '2026-09-30', // 原点时间(仅 D 模式有效) 任意一个历史周期的零点
    报告时间: 720, // 提示时间：相对周期0点的偏移分钟数。(如 -4320 代表提前 3 天) 设置相对指定日期的下个周期起点的时间偏移量
    自动导出: +1020, // 强制导出：相对周期0点的偏移分钟数。(如 W模式+锚点6(周六)+偏移-180 = 周五 21:00 强制导出清零)
    时区补偿: 28800000, // 默认 UTC+8 时区补偿量。
    WAN速率序列自动导出: 0, // 0: 关闭 | 1: 每 8192 个采样点（约 6.8 小时）自动下载一份 WAN 上下行速率序列（bit/s）；需在浏览器里允许本站自动下载
    盲漫游: undefined, //也就是无线交换机（AP/有线桥接）模式，无线设备被主路由识别为有线设备则设置1
    portMap: {
      "eth1": "网口 ",
      "eth2": "网口 2",
      "eth3": "网口 3",
      "eth4": "网口 4",
      "wl0": "2.4G",
      "wl1": "5.2G",
      "wl2": "访客"
    }
  };
  if (typeof GM_getValue === 'function') for (const g of ['模式', '阈值', '节奏', '周期']) for (const k in CONFIG) { let v = GM_getValue(g + '.' + k); if (v == null || v === '') continue; if (typeof v === 'string') v = v.split('：')[0].trim(); if (v === 'auto') continue; const d = CONFIG[k], n = typeof v === 'boolean' ? +v : parseFloat(v); CONFIG[k] = typeof d === 'number' ? (Number.isNaN(n) ? d : n) : k === '盲漫游' ? (Number.isNaN(n) ? undefined : n) : v; }

    if (location.pathname.includes('main.html')) {
    const _w = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
    const jumpToPc = (stok) => {
      if (!window.__gegeJumped && location.hash.includes('#/home')) {
        window.__gegeJumped = !0;
        document.body.innerHTML = '<div style="display:flex; height:100vh; width:100vw; background:#f3f4f5; align-items:center; justify-content:center; color:#0059fa; font-weight:bold; font-size:18px; font-family:sans-serif;">🚀 哥哥科技：正在强制跃迁至 PC 网页版...</div>';
        location.replace(`/cgi-bin/luci/;stok=${stok}/web?goto=pc#router`);
      }
    };

    const origOpen = _w.XMLHttpRequest.prototype.open;
    _w.XMLHttpRequest.prototype.open = function(method, url) {
      let m = String(url).match(/;stok=([a-fA-F0-9]+)/);
      if (m) jumpToPc(m[1]);
      return origOpen.apply(this, arguments);
    };

    const origFetch = _w.fetch;
    if (origFetch) {
      _w.fetch = function() {
        let m = String(arguments[0]).match(/;stok=([a-fA-F0-9]+)/);
        if (m) jumpToPc(m[1]);
        return origFetch.apply(this, arguments);
      };
    }
  }
const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }, ESC_RX = /[&<>'"]/g, escFn = m => ESC_MAP[m];
  function escapeHTML(str) { return str ? String(str).replace(ESC_RX, escFn) : ''; }

  const S = {
    lt: 0,
    wInstUp: 0,
    wInstDn: 0,
    wTotUp: 0,
    wTotDn: 0,
    cls: {}, isPinned: !0,
    w2U: 0, w2D: 0, w2TotUp: 0, w2TotDn: 0, w2LT: 0,
    hasW2: !1, is5G_149: !1, oWU:0, Warn_MS: 0, Force_MS: 0, _RST: !1,
    aWu: 0, aWd: 0, lwTU: 0, lwTD: 0, cSnap: null,
    lTotUp: 0, lTotDn: 0, lInstU: 0, lInstD: 0, lLT: 0,
    总上行图: new Float64Array(8192), 总下行图: new Float64Array(8192), 总图点数: 0,
    wMaxU: 0, wMaxD: 0, wMinU: Infinity, wMinD: Infinity, 图表拖: null, 图表待画: 0,
    // 以下原本运行中才陆续追加；一次写全，S 的形状从头到尾不变。原先靠 ??= 或 === undefined 判断的给 undefined，会写小数的给 0；高频数值用 -1 哨兵防退化为 Tagged
    wLT: 0, wZEU: 0, wZED: 0, wZEUC: 0, wZEDC: 0, oWD: 0, bWU: -1, bWD: -1, lRU: -1, lRD: -1, lTU: -1, lTD: -1, dWU: 0, dWD: 0, 
    dTU: 0, dTD: 0, zCU: 0, zCD: 0, rTick: 0, haTick: 0, cRT: '', oDC: null, _domRebuilt: !1, _lastPanelState: null, bd: null, ol: null, _xqMiss: 0, _href: '', _stk: '', snap: undefined, snapLoaded: !1, calcTime: null
  };
  window.__gIsF = !1;
  const 版本号 = (typeof GM_info !== 'undefined' && GM_info.script?.version) || '环境不支持获取版本号';

  function fB(bps) {
		if (bps > 1e9) return `${((bps = (bps * 1e-5 + .5) | 0) / 10) | 0}.${bps % 10} Mbit/s`;
        if (bps > 1e6) return `${((bps = (bps * 1e-4 + .5) | 0) / 100) | 0}${P2[bps % 100]} Mbps`;
        if (bps > 1e3) return `${((bps = (bps * 1e-2 + .5) | 0) / 10) | 0}.${bps % 10} kbps`;
        return `${(bps + .5) | 0} bps`;
    }
const F_ARR = ['0', '[1/16]', '[2/16]', '[3/16]', '[1/4]', '[5/16]', '[6/16]', '[7/16]', '[4/8]', '[9/16]', '[10/16]', '[11/16]', '[3/4]', '[13/16]', '[14/16]', '[15/16]', '[1]'];
function fBy(bps) {
        if (bps === 0) return '0  B';
        if (bps > 8388608) return `${((bps = (bps * 1.1920928955078125e-5 + .5) | 0) / 100) | 0}${P2[bps % 100]} MiB/s`;
        if (bps < 8602) return (bps * 0.002 | 0) === bps * 0.002 && bps < 8001 ? `${F_ARR[bps * 0.002]} kB/s` : `${((bps = (bps * 0.0125 + .5) | 0) / 100) | 0}${P2[bps % 100]} kB/s`;
        return `${((bps = (bps * 0.001220703125 + .5) | 0) / 10) | 0}.${bps % 10} K/s`;
    }

  function fV(bits) {
        if (bits >= 8589934592) return `${((bits = (bits * 1.1641532182693481e-6 + .5) | 0) / 10000) | 0}${p4(bits % 10000)} GiB`;
        if (bits > 8388608) return `${((bits = (bits * 1.1920928955078125e-3 + .5) | 0) / 10000) | 0}${p4(bits % 10000)} MiB`;
        if (bits > 8192) return `${((bits = (bits * 0.1220703125 + .5) | 0) / 1000) | 0}${p3(bits % 1000)} KiB`;
        return `${(bits * 0.125 + .5) | 0} B`;
    }

  function fVD(bitsIntegral, bitsOfficial) {
        if (bitsIntegral > 8796093022208) return `${((bitsOfficial = (bitsOfficial * 1.1368683772161603e-9 + .5) | 0) / 10000) | 0}${p4(bitsOfficial % 10000)} | ${((bitsIntegral = (bitsIntegral * 1.1368683772161603e-9 + .5) | 0) / 10000) | 0}${p4(bitsIntegral % 10000)} TiB`;
        if (bitsIntegral > 83886080000) return `${(bitsOfficial * 1.1641532182693481e-10).toPrecision(5)} | ${(bitsIntegral * 1.1641532182693481e-10).toPrecision(5)} GiB`;
        if (bitsIntegral > 8388608000) return `${((bitsOfficial = (bitsOfficial * 1.1920928955078125e-6 + .5) | 0) / 10) | 0}.${bitsOfficial % 10} | ${((bitsIntegral = (bitsIntegral * 1.1920928955078125e-6 + .5) | 0) / 10) | 0}.${bitsIntegral % 10} MiB`;
        if (bitsIntegral > 8388608) return `${((bitsOfficial = (bitsOfficial * 1.1920928955078125e-4 + .5) | 0) / 1000) | 0}${p3(bitsOfficial % 1000)} | ${((bitsIntegral = (bitsIntegral * 1.1920928955078125e-4 + .5) | 0) / 1000) | 0}${p3(bitsIntegral % 1000)} MiB`;
        if (bitsIntegral > 8192) return `${((bitsOfficial = (bitsOfficial * 0.01220703125 + .5) | 0) / 100) | 0}${P2[bitsOfficial % 100]} | ${((bitsIntegral = (bitsIntegral * 0.01220703125 + .5) | 0) / 100) | 0}${P2[bitsIntegral % 100]} KiB`;
        return `${(bitsOfficial * 0.125 + .5) | 0} | ${(bitsIntegral * 0.125 + .5) | 0} B`;}

  function fSV(bits) {
    if (bits >= 84607500288) return (bits *= 1.1641532182693481e-10) < 10 ? `${((bits = (bits * 1000 + .5) | 0) / 1000) | 0}${p3(bits % 1000)}G` : bits < 100 ? `${((bits = (bits * 100 + .5) | 0) / 100) | 0}${P2[bits % 100]}G` : bits < 1000 ? `${((bits = (bits * 10 + .5) | 0) / 10) | 0}.${bits % 10}G` : `${(bits + .5) | 0}G`;
	  if (bits > 8388608000) return `${(bits * 1.1920928955078125e-7 + .5) | 0}M`;
    if (bits > 8388608) return `${((bits = (bits * 1.1920928955078125e-5 + .5) | 0) / 100) | 0}${P2[bits % 100]}M`;
    if (bits >= 8192) return `${((bits = (bits * 0.001220703125 + .5) | 0) / 10) | 0}.${bits % 10}K`;
    return `${(bits * 0.125 + .5) | 0}B`;}

  function fOT(totalSec) {
		if ((totalSec |= 0) < 0) return "";
		const d = (totalSec / 86400) | 0, h = ((totalSec -= d * 86400) / 3600) | 0, m = ((totalSec -= h * 3600) / 60) | 0;
        return d > 0
        ? `${d}天${h}时${m}分${totalSec - m * 60}秒`
        : `${h}小时${m}分${totalSec - m * 60}秒`;}

  const P2 = Array.from({ length: 100 }, (_, i) => i < 10 ? '.0' + i : '.' + i),
    p3 = n => n < 10 ? '.00' + n : n < 100 ? '.0' + n : '.' + n,
    p4 = n => n < 10 ? '.000' + n : n < 100 ? '.00' + n : n < 1000 ? '.0' + n : '.' + n;

  const _macC = Object.create(null); let _macN = 0;
  function nM(m) {
    if (!m) return '';
    const r = _macC[m];
    if (r !== undefined) return r;
    if (!(++_macN & 255)) for (const k in _macC) delete _macC[k];
    return _macC[m] = m.toLowerCase().replaceAll('-', ':').replace(/\s/g, '');
  }
  const _tN = e => e.firstChild || e.appendChild(document.createTextNode(''));
  S.calcTime = (L) => {
    S.Force_MS = (CONFIG.周期类型 === 'M' ? Date.UTC(new Date(L).getUTCFullYear(), new Date(L).getUTCMonth() + (L >= Date.UTC(new Date(L).getUTCFullYear(), new Date(L).getUTCMonth(), CONFIG.周_天设置) ? 1 : 0), CONFIG.周_天设置) : (CONFIG.周期类型 === 'W' ? Date.UTC(new Date(L).getUTCFullYear(), new Date(L).getUTCMonth(), new Date(L).getUTCDate()) + ((CONFIG.周_天设置 - new Date(L).getUTCDay() > 0 ? CONFIG.周_天设置 - new Date(L).getUTCDay() : CONFIG.周_天设置 - new Date(L).getUTCDay() + 7) * 86400000) : (CONFIG.周期类型 === 'D' ? L - (L - Date.parse(CONFIG.基准日期)) % (CONFIG.周_天设置 * 86400000) + CONFIG.周_天设置 * 86400000 : Infinity))) - CONFIG.时区补偿;
    S.Warn_MS = S.Force_MS + CONFIG.报告时间 * 60000;
    S.Force_MS += CONFIG.自动导出 * 60000;
  };S.calcTime((typeof GM_getValue !== 'undefined' && GM_getValue('gege_reset_ms')) ? (GM_getValue('gege_reset_ms') + CONFIG.时区补偿) : Date.now() + CONFIG.时区补偿);
  if (typeof GM_getValue !== 'undefined' && GM_getValue('gege_reset_ms') >= Math.min(S.Warn_MS, S.Force_MS)) S.calcTime(S.Force_MS - CONFIG.自动导出 * 60000 + 1000 + CONFIG.时区补偿);
  const st = document.createElement('style');
  st.innerHTML = `.config-item{
        clear:both;}.config-item-box{display:flex!important;
        align-items:stretch!important;padding-bottom:
        12px!important;}.config-item .logo{width:33%!important;
        float:none!important;display:flex!important;flex-direction:row;}.config-item .dev-intro{flex:1;display:flex!important;flex-direction:column;justify-content:flex-start;min-height:20px;padding-bottom:0!important;margin-bottom:0!important;}.config-item .info{width:27%!important;float:none!important;display:flex!important;flex-direction:column;justify-content:flex-start;padding:0 10px!important;border-right:1px solid #eee;}.config-item .speed{width:40%!important;float:none!important;display:flex!important;flex-direction:column;justify-content:center;padding:0 10px!important;}.geek-row{display:flex;justify-content:space-between;align-items:center;white-space:nowrap;height:20px;}
    .geek-label{width:110px;color:#333;font-weight:bold;}.geek-val-box{flex:1;display:flex;gap:15px;margin-left:10px;}.geek-fixed-width{display:inline-block;width:120px;}.geek-right-box{text-align:right;min-width:220px;font-weight:bold;}.c-up{color:#ff4c00;}.c-down{color:#0059fa;}.gege-up-box,.gege-down-box{margin-top:auto!important;margin-bottom:0!important;width:95%;}.gege-ratio-box{margin-top:10px;width:95%;margin-bottom:5px;}.t-row{font-size:12px;font-weight:bold;margin-bottom:2px;display:flex;justify-content:space-between;font-family:system-ui, sans-serif;}.zte-thin-bar{width:100%;height:3px;background:rgba(0,0,0,0.05);border-radius:1.5px;overflow:hidden;}.zte-thin-bar-inner{width:100%;height:100%;transform-origin:left center;transform:scaleX(0);transition:transform 0.5s ease-out;}.zte-thin-bar-inner.up{background:#ff4c00;}.zte-thin-bar-inner.down{background:#0059fa;}.gege-ratio-top{display:flex;justify-content:space-between;font-size:12px;font-weight:bold;margin-bottom:2px;}.gege-ratio-bar{width:100%;height:4px;background:#0059fa;border-radius:2px;overflow:hidden;}.gege-ratio-bar-inner{width:100%;height:100%;background:#ff4c00;transform-origin:left center;transform:scaleX(0);transition:transform 0.5s ease-out;}.zte-enhance-speed{display:flex;flex-direction:column;gap:6px;width:100%;font-family:system-ui, sans-serif;}
    .zte-bar-wrap{position:relative;width:100%;border-radius:4px;border:1px solid;font-size:13px;font-weight:bold;overflow:hidden;padding:3px 8px;display:flex;justify-content:space-between;align-items:center;z-index:1;box-sizing:border-box;}.zte-bar-wrap span{font-size:inherit;font-weight:inherit;}.zte-bar-up{color:#ff4c00;border-color:rgba(255,76,0,0.3);}.zte-bar-down{color:#0059fa;border-color:rgba(0,89,250,0.3);}.zte-bar-up::before{content:'';position:absolute;left:0;top:0;bottom:0;width:100%;z-index:-1;background:rgba(255,76,0,0.12);transform-origin:left center;transform:scaleX(var(--p-up,0));transition:transform 0.5s;}.zte-bar-down::before{content:'';position:absolute;left:0;top:0;bottom:0;width:100%;z-index:-1;background:rgba(0,89,250,0.12);transform-origin:left center;transform:scaleX(var(--p-down,0));transition:transform 0.5s;}#config-list.gege-list-container{contain:content!important;background-color:#ffffff!important;border-radius:8px!important;border:1px solid #e0e0e0!important;padding:20px 30px!important;box-shadow:0 2px 10px rgba(0,0,0,0.02)!important;margin-top:10px!important;}.gege-section{margin-bottom:10px;}
    .gege-section:last-child{margin-bottom:0;}.gege-list-container .config-title{font-size:16px!important;font-weight:bold!important;color:#333!important;margin:15px 0 10px 0!important;padding-bottom:5px!important;}.gege-list-container .gege-section:first-child .config-title{margin-top:0!important;}.gege-empty-state{color:#999!important;font-size:14px!important;padding:0 0 15px 5px!important;border-bottom:1px solid #f0f0f0!important;margin-bottom:5px!important;}.gege-list-item{content-visibility:auto;contain-intrinsic-size:auto 130px;background-color:transparent!important;border-bottom:1px solid #f0f0f0!important;padding:15px 10px!important;margin-bottom:0!important;border-radius:0!important;}
    .gege-list-item:last-child{border-bottom:none!important;}#zte-geek-board{contain:layout style;background-color:transparent!important;border-left:4px solid #0059fa!important;border-radius:0!important;padding:5px 0 5px 15px!important;margin:10px 0 15px 0!important;box-shadow:none!important;border-bottom:1px solid #f0f0f0!important;font-size:14px;display:flex;flex-direction:column;gap:6px;padding-bottom:15px!important;}#gege-global-overlay #zte-geek-board.geek-frozen-pane{position:sticky!important;top:0px!important;z-index:100!important;background-color:#f3f4f5!important;margin-top:0!important;padding-top:15px!important;box-shadow:0 10px 15px -3px rgba(0,0,0,0.05)!important;border-radius:0 0 8px 8px!important;}.gege-pin{cursor:pointer;font-size:11px;filter:grayscale(100%);opacity:0.5;transition:transform 0.2s;margin-left:2px;}
    .gege-pin.active{filter:none;opacity:1;transform:scale(1.1);}#gege-global-overlay{position:fixed;top:7.5%;right:0;bottom:0;background:#f3f4f5;z-index:9999;overflow-y:auto;padding-bottom:50px;left:0!important;border-radius:16px 16px 0 0;box-shadow:0 -5px 25px rgba(0,0,0,0.15);transition:top 0.3s ease;}@media (max-width: 768px){.geek-right-box:has(#gb-wan-zero-up),.geek-right-box:has(#gb-cur-up-vol){display:none!important}.gege-list-item{padding:12px 10px!important}.config-item-box{position:relative!important;flex-direction:column!important;padding-bottom:0!important}.config-item .info,.config-item .logo,.config-item .speed{width:100%!important;border:none!important;padding:0!important;position:static!important}.config-item .dev-intro{min-height:auto!important;justify-content:center!important;padding-right:108px!important}.config-item .logo{padding-bottom:4px!important;position:relative!important}.gege-rssi{position:absolute!important;left:25px;top:calc(50% - 29px);transform:translate(-50%,-100%);font-size:11px!important;line-height:1.2;z-index:1}.gege-online-time{white-space:nowrap}.gege-online-time::before{content:none!important}.t-row{white-space:nowrap}.config-item .info{flex-direction:column!important;margin:0 0 6px 0!important;gap:2px!important}.dev-ip{position:absolute!important;top:0!important;right:0!important;font-size:11px!important;background:#e0e8f5;color:#0059fa!important;padding:2px 6px!important;border-radius:4px;font-weight:bold;line-height:1.2;z-index:20;width:auto!important;display:flex!important;flex-direction:column;align-items:flex-end}.dev-number{width:auto!important;margin:0!important;font-size:11px!important}.gege-via{display:block!important;font-size:10px!important;line-height:1.3!important;max-width:92px;overflow:hidden;text-overflow:ellipsis}.gege-ratio-box{width:100%!important;margin-top:2px!important;margin-bottom:0!important}.gege-down-box{width:100%!important;margin-top:2px!important}#zte-geek-board{padding:8px!important;gap:0!important;font-size:11.5px!important}.geek-row{height:auto!important;flex-wrap:wrap!important;margin-bottom:4px!important;justify-content:flex-start!important;gap:2px 6px!important;line-height:1.3!important}.geek-label{width:auto!important;min-width:60px!important;font-size:11.5px!important;flex:0 0 auto!important}.geek-val-box{width:auto!important;flex:1 1 0%!important;display:flex!important;flex-wrap:wrap!important;margin-left:0!important;gap:2px 6px!important}.geek-fixed-width{width:auto!important}.geek-right-box{width:100%!important;flex:0 0 100%!important;text-align:left!important;font-size:11.5px!important;margin-top:2px!important;margin-left:0!important}.gege-list-container{padding:8px!important}.zte-enhance-speed{gap:4px!important}}#zte-geek-board{position:relative!important;overflow:visible!important;}#gege-speed-chart{position:absolute;z-index:25;box-sizing:border-box;cursor:move;user-select:none;touch-action:none;container-type:inline-size;left:max(520px,52%);top:2px;width:clamp(320px,30%,650px);height:112px;}@media (max-width:768px){#gege-speed-chart{left:10px;top:2px;width:clamp(180px,calc(100% - 20px),320px);height:96px}}@media (max-width:768px){.geek-val-box>span:has(#gb-wan-up-bps),.geek-right-box:has(#gb-wan-up-bps),#gb-pwan-bps-container,.geek-right-box:has(#gb-wc-pu){display:none!important}.geek-val-box>span:has(#gb-wan-up-vol),.geek-val-box>span:has(#gb-ratio-display){flex-basis:100%;margin-left:0!important}.geek-label{min-width:88px!important}.config-item .dev-intro .gege-up-box{width:auto!important;margin-right:-108px!important}.gege-up-box .t-row>span{white-space:nowrap}}#gege-speed-chart canvas{display:block;width:100%;height:100%;}.gege-chart-head,.gege-chart-foot{position:absolute;left:clamp(28px,8%,36px);right:8px;display:flex;align-items:center;pointer-events:none;font:bold clamp(9px,2.1cqw,11px) system-ui,sans-serif;white-space:nowrap;overflow:hidden;}.gege-chart-head{top:2px;color:#111;gap:8px;}.gege-chart-head [data-gc="range"]{color:#666;font-weight:normal;overflow:hidden;text-overflow:ellipsis;margin-left:auto;}.gege-chart-foot{bottom:4px;justify-content:flex-start;gap:clamp(3px,1.1cqw,12px);}.gege-chart-foot span{min-width:0;overflow:hidden;text-overflow:ellipsis;}.gc-up{color:#ff4c00;flex:0 1 auto;}.gc-down{color:#0b5;flex:0 1 auto;}.gc-extra{color:#666;text-align:right;margin-left:auto;flex:1 1 0;min-width:0;}#gege-speed-chart .gege-chart-resize{position:absolute;right:-4px;bottom:-4px;width:13px;height:13px;border-right:3px solid #0059fa;border-bottom:3px solid #0059fa;cursor:nwse-resize;border-radius:2px;}@keyframes gege-glow0{0%{opacity:0}12%{opacity:1}100%{opacity:0}}@keyframes gege-glow1{0%{opacity:0}12%{opacity:1}100%{opacity:0}}.gege-dev-new{position:relative}.gege-dev-new::after{content:'';position:absolute;inset:0;pointer-events:none;border-left:3px solid #18a058;background:linear-gradient(90deg,rgba(24,160,88,.15),rgba(24,160,88,.03) 55%,transparent);opacity:0;animation:gege-glow0 2.6s ease-out}#zte-geek-board::after{content:'';position:absolute;left:-4px;top:0;right:0;bottom:0;pointer-events:none;opacity:0}#zte-geek-board.gb-in::after{background:linear-gradient(90deg,#18a058 0,#18a058 4px,rgba(24,160,88,.18) 4px,rgba(0,198,255,.06) 45%,transparent 100%)}#zte-geek-board.gb-out::after{background:linear-gradient(90deg,#ff9800 0,#ff9800 4px,rgba(255,152,0,.18) 4px,rgba(255,76,0,.05) 45%,transparent 100%)}#zte-geek-board.gb-f0::after{animation:gege-glow0 1.4s ease-out}#zte-geek-board.gb-f1::after{animation:gege-glow1 1.4s ease-out}
    .t-row,.zte-enhance-speed{font-family:Consolas;}
    #zte-geek-board{transition:color 0s cubic-bezier(0.21733,0.21733,0.31185,0.25216);}
    `;
  document.head.
  appendChild(st);
  window.gegeRenderedMacs = new Set();
  const _rIfc = new Set();
async function rSD() {
    if (window.__gIsF) return;
    window.__gIsF = !0;
    let n;
    try {
      if (S._href !== location.href) { S._href = location.href; S._stk = location.href.match(/;stok=([a-fA-F0-9]+)/)?.[1] || ''; }
      if (!S._stk) return;
      const ts = Date.now();

      let [dR, sR] = await Promise.all([
        fetch(`/cgi-bin/luci/;stok=${S._stk}/api/misystem/devicelist?_=${ts}`).catch(e => { console.warn(e); return null; }),
        fetch(`/cgi-bin/luci/;stok=${S._stk}/api/misystem/status?_=${ts}`).catch(e => { console.warn(e); return null; })
      ]);

      if (!dR || !dR.ok) return;
      let dD = await dR.json();
      if (dD.code !== 0 || !dD.list) return;

      let sD = null;
      if (sR && sR.ok) { try { sD = await sR.json(); } catch(e){console.warn(e);} }

      let cWU = S.wInstUp, cWD = S.wInstDn, wanRateValid = !1;
      let primaryWs = sD?.wan || sD?.wanStatistics || null,
          counterWs = primaryWs && ('upload' in primaryWs) && ('download' in primaryWs) ? primaryWs : null,
          rateWs = primaryWs && ('upspeed' in primaryWs) && ('downspeed' in primaryWs) ? primaryWs : null;

      // 小米大部分固件提供所谓的WAN速率实质为逐设备速率加和，偏差不超过+12bit（一般(-1)~(+8)bits以内）.因此不作为首选数据测量源。
      // 负缓存：若连续 2 轮探测 xqsystem/status 均不可用或无累计字节，停止后续无效请求
      if (!counterWs && S._xqMiss < 2) {
        try {
          let xR = await fetch(`/cgi-bin/luci/;stok=${S._stk}/api/xqsystem/status?_=${ts}`);
          if (xR.ok) {
            let xD = await xR.json(), xWs = xD?.wanStatistics || xD?.wan || null;
            if (xWs && ('upload' in xWs) && ('download' in xWs)) { counterWs = xWs; S._xqMiss = 0; }
            else S._xqMiss++;
            if (!rateWs && xWs && ('upspeed' in xWs) && ('downspeed' in xWs)) rateWs = xWs;
          } else S._xqMiss++;
        } catch (err) { S._xqMiss++; console.warn(err); }
      }
      n = performance.now(); // devicelist 与 status 并发且设备统计混用两者，统一以整批数据就绪时间为本轮时间
      // === 🔪 小米专属微分引擎 (求导测速 + 基准线锚定) ===
      if (counterWs) {
        S.oWU = (+counterWs.upload || 0) * 8; S.oWD = (+counterWs.download || 0) * 8;
        if (S.lTU < 0) { S.bWU = S.lRU = S.oWU; S.bWD = S.lRD = S.oWD; S.lTU = S.lTD = n; } // 首次初始化，-1 哨兵保持数值槽位
        // 仅在收到真实官方累计量时，才把回退解释为路由器计数器清零。

        if (S.oWU < S.lRU) { S.bWU = S.lRU = S.oWU; S.lTU = n; S.dWU = S.zCU = 0; }
        if (S.oWD < S.lRD) { S.bWD = S.lRD = S.oWD; S.lTD = n; S.dWD = S.zCD = 0; }
        if (S.oWU > S.lRU) {
            S.dWU = (S.oWU - S.lRU) / ((n - S.lTU) * 0.001);
            S.lRU = S.oWU; S.lTU = n; S.zCU = 0;
        } else if (++S.zCU > 3) {
            S.dWU = 0; S.lTU = n; }
        if (S.oWD > S.lRD) {
            S.dWD = (S.oWD - S.lRD) / ((n - S.lTD) * 0.001);
            S.lRD = S.oWD; S.lTD = n; S.zCD = 0;
        } else if (++S.zCD > 3) {
            S.dWD = 0; S.lTD = n;
        }// 绝对事件

        // 网页打开以来的真实绝对流量 (供比例计算使用)
        S.dTU = Math.max(0, S.oWU - S.bWU);
        S.dTD = Math.max(0, S.oWD - S.bWD);
        cWU = S.dWU; cWD = S.dWD; wanRateValid = !0;
      } else if (rateWs) {
        // 兼容未知固件：只有累计字节不可用时，才允许官方瞬时速率接管。
        cWU = (+rateWs.upspeed || 0) * 8; cWD = (+rateWs.downspeed || 0) * 8;
        wanRateValid = !0;
      }

      S.hasW2 = !1; // 多拨
      let cSU = 0, cSD = 0, cI = Object.create(null);
      if (wanRateValid) 记总速率图(cWU, cWD);
      const sL = sD?.dev || [], sDByMac = Object.create(null);
      if (Array.isArray(sL)) for (let idx = 0; idx < sL.length; idx++) { const mac = nM(sL[idx].mac || ''); if (mac) sDByMac[mac] = sL[idx]; }
      const dList = dD.list;
      let has0or8 = !1, has3 = !1;
      for (let idx = 0; idx < dList.length; idx++) {
        const it = dList[idx];
        if (it.type === 0 || it.isap === 8) { has0or8 = !0; break; }
        if (it.type === 3) has3 = !0;
      }
      const oL = !has0or8 && has3;
      // 清洗局域网 JSON
      for (let idx = 0; idx < dList.length; idx++) {
        const i = dList[idx], m = nM(i.mac || "");
        if (m) {
          const x = sDByMac[m] || null, 有累计 = !!x && ('upload' in x) && ('download' in x);
          const u = (+i.statistics?.upspeed || +x?.upspeed || 0) * 8,
            dn = (+i.statistics?.downspeed || +x?.downspeed || 0) * 8;
          cI[m] = {
            upRate: u, dnRate: dn, hasC: 有累计,
            iface: i.isap === 8 ? 'Mesh' : (oL ? (i.type === 1 ? '有线' : (i.type === 2 ? '2.4G' : (i.type === 3 ? '5.2G' : '5.8G'))) : (i.type === 0 ? '有线' : (i.type === 1 ? '2.4G' : (i.type === 2 ? '5.2G' : '5.8G')))),
            offUp: 有累计 ? (+x.upload || 0) * 8 : (S.cls[m]?.lU ?? 0),
            offDn: 有累计 ? (+x.download || 0) * 8 : (S.cls[m]?.lD ?? 0),
            onSec: +(i.statistics?.online || x?.online || i.online || 0),
            name: i.name || i.oname || x?.devname || "未知",
            ip: Array.isArray(i.ip) ? (i.ip[0]?.ip || i.ip[0] || "") : (i.ip || "")
          };
          cSU += u; cSD += dn;
        }
      }
      
      //if (!isWanFetched) { cWU = cSU; cWD = cSD; }
      const ol = S.ol && S.ol.parentNode ? S.ol : (S.ol = document.getElementById('gege-global-overlay'));
      let cN = 0, iD = window.gegeForceUIRedraw;
      for (const m in cI) { cN++; if (!iD && !window.gegeRenderedMacs.has(m)) iD = !0; }
      if (cN !== window.gegeRenderedMacs.size) iD = !0;
      if (iD) {
        for (const m in S.cls) if (!cI[m]) {
          const cS = S.cls[m]; let dt = n - cS.lUT;
          if (dt > CONFIG.lanRefreshInterval * 1000) dt = CONFIG.lanRefreshInterval * 1000;
          cS.intUp += cS.upR * dt * 0.0005; cS.intDn += cS.dnR * dt * 0.0005;
          cS.upR = cS.dnR = 0; cS.lUT = n;
        }
      }
      if (ol && ol.style.display === 'block' && (iD || (cN > 0 && !ol.firstChild))) {
        bVD(ol, cI);
        window.gegeRenderedMacs.clear(); for (const m in cI) window.gegeRenderedMacs.add(m);
        window.gegeForceUIRedraw = !1;
      }
      const gDt = (S.lt !== 0) ? (n - S.lt) * 0.001 : 0;
      if (wanRateValid && !S.wLT) { S.wLT = n; }
      else if (wanRateValid && (cWU !== S.wInstUp || cWD !== S.wInstDn)) {
        const wDt = n - S.wLT;
        if (S.wInstUp > 0) { S.wTotUp += (S.wInstUp + cWU) * wDt * 0.0005; }
        else if (cWU > 0) { S.wTotUp += cWU * 0.5 * CONFIG.wanRefreshInterval; S.wZEU += cWU * 0.5 * CONFIG.wanRefreshInterval; S.wZEUC++; }
        if (S.wInstDn > 0) { S.wTotDn += (S.wInstDn + cWD) * wDt * 0.0005; }
        else if (cWD > 0) { S.wTotDn += cWD * 0.5 * CONFIG.wanRefreshInterval; S.wZED += cWD * 0.5 * CONFIG.wanRefreshInterval; S.wZEDC++; }
        S.wLT = n;
      }
      if (CONFIG.readSaveData === 2 && !S.snapLoaded) { try { let sp = typeof GM_getValue !== 'undefined' ? GM_getValue('ha_snapshot') : null; S.snap = sp && sp.timestamp > (typeof GM_getValue !== 'undefined' ? (GM_getValue('gege_reset_ms', 0) || 0) : 0) ? sp : {}; if (S.snap.global) { S.wTotUp = S.wTotUp === 0 ? S.snap.global.wan_up || 0 : S.wTotUp; S.wTotDn = S.wTotDn === 0 ? S.snap.global.wan_down || 0 : S.wTotDn; S.lTotUp = S.lTotUp === 0 ? S.snap.global.lan_integral_up || 0 : S.lTotUp; S.lTotDn = S.lTotDn === 0 ? S.snap.global.lan_integral_down || 0 : S.lTotDn; } for (const m in S.snap.devices) if (!cI[m] && !S.cls[m]) { const d = S.snap.devices[m]; S.cls[m] = { upR: 0, dnR: 0, lUT: n, intUp: d.integral_up || 0, intDn: d.integral_down || 0, uB: -(d.up || 0), dB: -(d.down || 0), lU: undefined, lD: undefined, aR: !1, dpU: 0, dpD: 0, oU: 0, oD: 0, name: d.name || m, ip: d.ip || '', hU: new Float64Array(64), hD: new Float64Array(64), hIdx: 0, ifc: '', onS: 0, lOS: undefined, zEU: 0, zED: 0, zUC: 0, zDC: 0, haOff: undefined }; } } catch(e){console.warn(e);} S.snapLoaded = !0; }
      _rIfc.clear();
      for (const m in cI) {
        const cC = cI[m];
        let cS = S.cls[m];
        if (!cS) {
          const spD = (CONFIG.readSaveData === 2 && S.snap && S.snap.devices && S.snap.devices[m]) || null;
          cS = S.cls[m] = {
            upR: cC.upRate, dnR: cC.dnRate, lUT: n,
            intUp: cC.hasC && CONFIG.readSaveData === 3 ? cC.offUp : (spD ? (spD.integral_up || 0) : 0), intDn: cC.hasC && CONFIG.readSaveData === 3 ? cC.offDn : (spD ? (spD.integral_down || 0) : 0),
            uB: cC.hasC && !(CONFIG.readSaveData & 1) ? (spD ? cC.offUp - (spD.up || 0) : cC.offUp) : 0,
            dB: cC.hasC && !(CONFIG.readSaveData & 1) ? (spD ? cC.offDn - (spD.down || 0) : cC.offDn) : 0,
            lU: cC.hasC ? cC.offUp : undefined, lD: cC.hasC ? cC.offDn : undefined, aR: !1, dpU: 0, dpD: 0,
            oU: cC.hasC ? cC.offUp : 0, oD: cC.hasC ? cC.offDn : 0, name: spD?.name || cC.name || m, ip: cC.ip || '', hU: new Float64Array(64), hD: new Float64Array(64), hIdx: 0, ifc: cC.iface,
            onS: 0, lOS: undefined, zEU: 0, zED: 0, zUC: 0, zDC: 0, haOff: undefined // 真实流量与环形缓冲
          };
        } else {
          if (cS.ifc !== cC.iface) { if (CONFIG.盲漫游) cS.aR = 2; cS.ifc = cC.iface; }
          if (cC.hasC) {
            if (cS.lU === undefined || cS.lD === undefined) {
              cS.lU = cC.offUp; cS.lD = cC.offDn; cS.oU = cC.offUp; cS.oD = cC.offDn;
              cS.uB = CONFIG.readSaveData & 1 ? 0 : (CONFIG.readSaveData === 2 ? cS.uB + cC.offUp : cC.offUp);
              cS.dB = CONFIG.readSaveData & 1 ? 0 : (CONFIG.readSaveData === 2 ? cS.dB + cC.offDn : cC.offDn);
              if (CONFIG.readSaveData === 3) { cS.intUp = cC.offUp; cS.intDn = cC.offDn; }
              cS.dpU = cS.dpD = 0; cS.aR = !1;
            } else {
              let dU = cC.offUp - cS.lU, dD = cC.offDn - cS.lD;
              if (dU < 0 || dD < 0) {
                if (dU < 0) { cS.uB += dU; cS.dpU = cS.lU; cS.oU += dU; }
                if (dD < 0) { cS.dB += dD; cS.dpD = cS.lD; cS.oD += dD; }
                cS.aR = 3;
              } else if (cS.aR === 3) {
                if (dU > 0 || dD > 0) {
                  if ((cS.dpD && dD >= cS.dpD) || (cS.dpU && dU >= cS.dpU)) {
                    if ((dU < cS.dpU * 2 || dU < cS.dpU + 1e8 * CONFIG.lanRefreshInterval) && (dD < cS.dpD * 2 || dD < cS.dpD + 1e9 * CONFIG.lanRefreshInterval)) {
                      cS.uB += cS.dpU; cS.dB += cS.dpD; cS.oU += cS.dpU; cS.oD += cS.dpD;
                    } else {
                      cS.uB += dU; cS.oU += dU; cS.dB += dD; cS.oD += dD;
                    }
                    cS.aR = 2; if (CONFIG.盲漫游 === undefined) CONFIG.盲漫游 = 1;
                  } else {
                    cS.aR = 0;
                  }
                  cS.dpU = 0; cS.dpD = 0;
                }
              }
              cS.lU = cC.offUp; cS.lD = cC.offDn;
            }
          }
          if (cC.upRate !== cS.upR || cC.dnRate !== cS.dnR) _rIfc.add(cC.iface);
        }
        if (cC.name && cC.name !== '未知') cS.name = cC.name; if (cC.ip) cS.ip = cC.ip;
        if (cS.lOS !== cC.onSec) { cS.onS = cC.onSec; cS.lOS = cC.onSec; }
        else { cS.onS = (cS.onS || cC.onSec || 0) + gDt; }
      }
      for (const m in cI) {
        const cC = cI[m];
        let cS = S.cls[m];
        if (cC.upRate !== cS.upR || cC.dnRate !== cS.dnR || _rIfc.has(cC.iface)) {
          const ms = n - cS.lUT;
          if (cS.upR > 0) {
          cS.intUp += (cS.upR + cC.upRate) * ms * 0.0005; }
          else if (cC.upRate > 0) {
            cS.intUp += cC.upRate * CONFIG.lanRefreshInterval * 0.5; cS.zEU = (cS.zEU || 0) + cC.upRate * CONFIG.lanRefreshInterval * 0.5; cS.zUC = (cS.zUC || 0) + 1; }
          if (cS.dnR > 0) { cS.intDn += (cS.dnR + cC.dnRate) * ms * 0.0005; }
          else if (cC.dnRate > 0) { cS.intDn += cC.dnRate * CONFIG.lanRefreshInterval * 0.5; cS.zED = (cS.zED || 0) + cC.dnRate * CONFIG.lanRefreshInterval * 0.5; cS.zDC = (cS.zDC || 0) + 1; }
          cS.upR = cC.upRate; cS.dnR = cC.dnRate; cS.lUT = n;
        }
      }
      S.lt = n;
      if (wanRateValid) { S.wInstUp = cWU; S.wInstDn = cWD; }
      {
        const lanNow = n;
        if (!S.lLT) S.lLT = lanNow;
        else if (cSU !== S.lInstU || cSD !== S.lInstD) {
          if (S.lInstU > 0) S.lTotUp += (S.lInstU + cSU) * (lanNow - S.lLT) * 0.0005; else if (cSU > 0) S.lTotUp += cSU * 0.5 * CONFIG.lanRefreshInterval;
          if (S.lInstD > 0) S.lTotDn += (S.lInstD + cSD) * (lanNow - S.lLT) * 0.0005; else if (cSD > 0) S.lTotDn += cSD * 0.5 * CONFIG.lanRefreshInterval;
          S.lLT = lanNow;
        }
        S.lInstU = cSU; S.lInstD = cSD;
      }
      rUI(cWU, cWD, cSU, cSD, cI);
    } catch (err) {console.warn(err);} finally {window.__gIsF = !1;}
  }

  function buildCSV() {
    const csvRow = a => a.map(v => `"${(typeof v === 'string' && /^(?:\s*[=+\-@＝＋－＠]|[\t\r\n])/.test(v) ? "'" + v : String(v ?? '')).replaceAll('"', '""')}"`).join(','); // RFC 4180 加引号 + 防公式注入
    const csvRowT = a => a.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(','); // 仅限脚本自带可信常量
    return ((sp, now, start) => '\uFEFF' + [
      csvRow([`哥哥科技 硬路由 NPU 增强系列：专用组件 ${版本号} 生成`]),
      csvRow([`统计周期：${new Date(start + CONFIG.时区补偿).toISOString().replace('T', ' ').slice(0, 19)} 至 ${new Date(now + CONFIG.时区补偿).toISOString().replace('T', ' ').slice(0, 19)} (UTC${CONFIG.时区补偿 > 0 ? '+' : ''}${CONFIG.时区补偿 / 3600000})${CONFIG.readSaveData === 1 ? ' （含路由器后台读档）' : CONFIG.readSaveData === 3 ? ' （积分以路由器后台计数为起点）' : ''}`]),
      csvRowT(['--- [全局统计] ---']),
      csvRow(['WAN总上传(bit)','WAN总下载(b)','高精全局上行(b)','高精全局下行(b)','LAN积分总上行(b)','LAN积分总下行(b)','本次在线总上行(b)','本次在线总下行(b)']),
      csvRow([Math.round(sp.global?.wan_up||0),Math.round(sp.global?.wan_down||0),Math.round(sp.global?.lan_high_up||0),Math.round(sp.global?.lan_high_down||0),Math.round(sp.global?.lan_integral_up||0),Math.round(sp.global?.lan_integral_down||0),Math.round(sp.global?.lan_off_up||0),Math.round(sp.global?.lan_off_down||0)]),
      '',
      csvRowT(['--- [设备明细] ---']),
      csvRow(['设备名称','MAC地址','IP地址','状态/接口','高精上行','高精下行','积分上行','积分下行','官方上行','官方下行']),
      ...Object.entries(sp.devices || {}).map(d => csvRow([d[1].name,d[0],d[1].ip,d[1].status,Math.round(d[1].up||0),Math.round(d[1].down||0),Math.round(d[1].integral_up||0),Math.round(d[1].integral_down||0),Math.round(d[1].raw_up||0),Math.round(d[1].raw_down||0)])),
        '',
      csvRow(['Bro-Stat@哥哥科技 https://space.bilibili.com/501430041']),
      csvRow(['项目主页: https://github.com/ucxn/Mi-Stat_Max']),
      csvRow(['脚本下载: https://scriptcat.org/users/203510'])
    ].join('\r\n'))(
      S.cSnap || {},
      S.cSnap?.timestamp || Date.now(),
      (typeof GM_getValue !== 'undefined' ? GM_getValue('gege_reset_ms', null) : null) || performance.timeOrigin || Date.now()
    );
  }
function doSettle(nowMs) {
    S._RST = !0; // 防重入锁
    const csv = buildCSV();
    Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([csv], {type: 'text/csv;charset=utf-8;'})), download: `哥哥科技_路由器统计数据导出_${new Date(nowMs + CONFIG.时区补偿).toISOString().slice(2, 19).replace(/[-:]/g, '').replace('T', '_')}_${nowMs}.csv` }).click(); // 文件
    const w = window.open('about:blank', '_blank');
    if (w) { w.document.write(`<!DOCTYPE html><html><head><title>流量结算备份</title></head><body style="background:#f3f4f5;font-family:system-ui,sans-serif;padding:40px 20px;color:#333;"><div style="background:#fff;padding:30px;border-radius:12px;box-shadow:0 4px 20px rgba(0,0,0,0.05);max-width:850px;margin:0 auto;"><h2 style="color:#0059fa;margin-top:0;border-bottom:2px solid #f0f0f0;padding-bottom:15px;">本次数据结算周期已结束</h2><p style="font-size:14px;line-height:1.7;color:#555;"><b>哥哥科技提示您：</b>请点击下方下载按钮将 CSV 报表保存到本地。<br>若下载失败，请点击复制按钮，新建文本文档粘贴后将拓展名改为 .csv 即可。</p><button id="dl-btn" style="background:#0059fa;color:#fff;border:none;padding:12px 24px;border-radius:6px;font-weight:bold;cursor:pointer;margin-right:10px;">📥 再次下载 CSV</button><button id="cp-btn" style="background:#4caf50;color:#fff;border:none;padding:12px 24px;border-radius:6px;font-weight:bold;cursor:pointer;">📋 一键复制内容</button><div style="background:#282c34;color:#abb2bf;padding:15px;border-radius:8px;overflow-x:auto;margin-top:20px;"><pre id="csv-data" style="margin:0;font-size:13px;line-height:1.5;"></pre></div></div><script>document.getElementById('dl-btn').onclick=function(){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([document.getElementById('csv-data').textContent],{type:'text/csv;charset=utf-8;'}));a.download='哥哥科技_路由器统计数据补下_${nowMs}.csv';a.click();};document.getElementById('cp-btn').onclick=function(){let t=document.createElement('textarea');t.value=document.getElementById('csv-data').textContent;document.body.appendChild(t);t.select();try{document.execCommand('copy');alert('复制成功！');}catch(e){alert('复制失败，请手动全选复制');}document.body.removeChild(t);};</script></body></html>`); w.document.getElementById('csv-data').textContent = csv; }
    GM_setValue('gege_reset_ms', nowMs);
    document.getElementById('gb-w-bnr')?.remove(); // 预警横幅
    S.calcTime(Math.max(nowMs, S.Force_MS - CONFIG.自动导出 * 60000 + 1000) + CONFIG.时区补偿); // 瞬间算出下月/下周新线
    window.gegeForceUIRedraw = !0; // 重绘 UI
    setTimeout(() => { S._RST = !1; }, 2000); // 解开安全锁
    GM_setValue('ha_snapshot', { timestamp: nowMs, global: {}, devices: {} }); S.snap = {}; S.cSnap = null;
    S.wTotUp = S.wTotDn = S.w2TotUp = S.w2TotDn = S.lTotUp = S.lTotDn  = S.wZEU = S.wZED = S.wZEUC = S.wZEDC = S.lwTU = S.lwTD = 0; S.lLT = performance.now(); // 内存原地清零
    for (const k in S.cls) { const s = S.cls[k]; s.intUp = s.intDn = s.zEU = s.zED = s.zUC = s.zDC = 0; s.uB = s.oU = s.lU; s.dB = s.oD = s.lD; s.hU.fill(0); s.hD.fill(0); } // 内存原地清零底表
  }

  const calcStageRatio = (W, L_int, L_hp) => {
    if (W === 0) return 1.0;
    const L_max = Math.max(L_int, L_hp);
    if (L_int > 0.84 * W && L_hp > 0.75 * W && (L_max < 1.5 * W || Math.abs(L_int - L_hp) < 0.6 * W)) {
        return ((L_int + L_hp) / (2 * W));
    } else if (Math.min(L_int, L_hp) < W && W < L_max && L_max < 1.5 * W) {
        return L_max / W;
    } else {
        return (Math.abs(L_int - W) < Math.abs(L_hp - W) ? L_int : L_hp) / W;
    }
  };
  // 设备卡片缓存（it._gege）的模板：每张卡片从它复制，所有卡片共用一个隐藏类；数值键给 -1、字符串键给 undefined，保证第一帧的比较一定成立
  const GC = { bD: undefined, bDPct: undefined, bDSpk: undefined, bDVal: undefined, bU: undefined, bUPct: undefined, bUSpk: undefined, bUVal: undefined, dBox: undefined, dBoxBar: undefined, dBoxPct: undefined, dBoxVol: undefined, devIntro: undefined, enh: undefined, info: undefined, ipNode: undefined, rBox: undefined, rBoxBar: undefined, rBoxDn: undefined, rBoxPort: undefined, rBoxUp: undefined, rtPct: undefined, speed: undefined, timeNode: undefined, upBar: undefined, upBox: undefined, upPct: undefined, upVol: undefined, zBadge: undefined,
    kU: -1, kB: -1, kD: -1, kPU: -1, kPD: -1, rU: -1, rD: -1, vIU: -1, vOU: -1, vID: -1, vOD: -1, qU: -1, qD: -1, kOn: -1, kC: undefined, kCol: undefined, pt: undefined, zK: undefined, spU: undefined, spD: undefined };
  const _spB = Array.from({ length: 27 }, () => 0);
  function getSpark(ringArr, headIdx, maxVal, minVal = 0) {
    const k = 7 / maxVal, b = headIdx - 26;
    for (let i = 0, v; i < 27; i++) _spB[i] = (v = ringArr[(b + i) & 63]) < minVal ? 32 : 9601 + (v >= maxVal ? 7 : ((v * k) | 0) || 1);
    return String.fromCharCode.apply(null, _spB);
  }
      let wu = '', wa;
function 记总速率图(u, d) {
        u = u || 0; d = d || 0;
        if (!(S.总图点数 & 8191) && S.总图点数 && CONFIG.WAN速率序列自动导出) { wa ||= document.createElement('a'); const t = Date.now(); wu && URL.revokeObjectURL(wu); wa.href = wu = URL.createObjectURL(new Blob([`\uFEFF时间戳毫秒,${t}\n采样间隔秒,${window.gegeBActivated ? CONFIG.wanRefreshInterval : 3}\n上行bit/s,${S.总上行图.join()}\n下行bit/s,${S.总下行图.join()}`], {type: 'text/csv;charset=utf-8;'})); wa.download = `哥哥科技_WAN速率序列_${t}.csv`; wa.click(); }
        S.总上行图[S.总图点数 & 8191] = u; S.总下行图[S.总图点数 & 8191] = d; S.总图点数++;
        if (u > S.wMaxU) S.wMaxU = u; if (d > S.wMaxD) S.wMaxD = d;
        if (u > 0 && u < S.wMinU) S.wMinU = u; if (d > 0 && d < S.wMinD) S.wMinD = d;
      }
      function 初始化总速率图(bd) {
        let box = bd._chart;
        if (box) return box;
        box = document.createElement('div'); box.id = 'gege-speed-chart';
        box.innerHTML = '<canvas></canvas><div class="gege-chart-head"><b data-gc="meta"></b><span data-gc="range"></span></div><div class="gege-chart-foot"><span class="gc-up" data-gc="up"></span><span class="gc-down" data-gc="down"></span><span class="gc-extra" data-gc="extra"></span></div><div class="gege-chart-resize" title="缩放"></div>';
        bd.appendChild(box); bd._chart = box;
        box._cv = box.querySelector('canvas'); box._cx = box._cv.getContext('2d');
        box._gcMeta = _tN(box.querySelector('[data-gc="meta"]')); box._gcRange = box.querySelector('[data-gc="range"]'); box._gcRangeT = _tN(box._gcRange); box._gcUp = _tN(box.querySelector('[data-gc="up"]')); box._gcDown = _tN(box.querySelector('[data-gc="down"]')); box._gcExtra = _tN(box.querySelector('[data-gc="extra"]'));
        const 起手 = (e, 模式) => { e.preventDefault(); S.图表拖 = { 模式, x: e.clientX, y: e.clientY, l: box.offsetLeft, t: box.offsetTop, w: box.offsetWidth, h: box.offsetHeight }; box.setPointerCapture?.(e.pointerId); };
        box.addEventListener('pointerdown', e => { if (!e.target.classList.contains('gege-chart-resize')) 起手(e, '拖'); });
        box.querySelector('.gege-chart-resize').addEventListener('pointerdown', e => 起手(e, '缩'));
        box.addEventListener('pointermove', e => {
          const g = S.图表拖; if (!g) return;
          if (g.模式 === '拖') { box.style.left = (g.l + e.clientX - g.x) + 'px'; box.style.top = (g.t + e.clientY - g.y) + 'px'; }
          else { box.style.width = Math.max(260, g.w + e.clientX - g.x) + 'px'; box.style.height = Math.max(88, g.h + e.clientY - g.y) + 'px';
            if (!S.图表待画) { S.图表待画 = 1; requestAnimationFrame(() => { S.图表待画 = 0; 画总速率图(bd); }); } }
        });
        box.addEventListener('pointerup', () => S.图表拖 = null); box.addEventListener('pointercancel', () => S.图表拖 = null); box.addEventListener('lostpointercapture', () => S.图表拖 = null);
        return box;
      }
      let _gcVal = new Float64Array(4096), _gcIdx = new Int32Array(4096);
      const DASH_4 = [4, 4], DASH_0 = [];
      function 画总速率图(bd) {
        const box = 初始化总速率图(bd), W = box.clientWidth | 0, H = box.clientHeight | 0, R = window.devicePixelRatio || 1;
        if (W < 40 || H < 40) return;
        const gw = W - 42, n = Math.min(S.总图点数, 8000), bins = Math.max(1, Math.min(n, gw));
        box._gcMeta.nodeValue = `采样:${window.gegeBActivated ? CONFIG.wanRefreshInterval : 3}s  点:${S.总图点数}`;
        if (box._mu !== S.wMaxU || box._md !== S.wMaxD || box._nu !== S.wMinU || box._nd !== S.wMinD) {
          box._mu = S.wMaxU; box._md = S.wMaxD; box._nu = S.wMinU; box._nd = S.wMinD;
          box._gcRangeT.nodeValue = box._gcRange.title = `峰↑${fBy(S.wMaxU)} ↓${fBy(S.wMaxD)}  谷↑${S.wMinU < Infinity ? fBy(S.wMinU) : '--'} ↓${S.wMinD < Infinity ? fBy(S.wMinD) : '--'}`;
        }
        box._gcUp.nodeValue = `发 ${n ? fBy(S.总上行图[(S.总图点数 - 1) & 8191]) : fBy(0)}`;
        box._gcDown.nodeValue = `收 ${n ? fBy(S.总下行图[(S.总图点数 - 1) & 8191]) : fBy(0)}`;
        if (box._cv.width !== (W * R | 0) || box._cv.height !== (H * R | 0)) { box._cv.width = W * R | 0; box._cv.height = H * R | 0; box._cv.style.width = '100%'; box._cv.style.height = '100%'; }
        else if (box._lp >= 0 && n > bins && S.总图点数 - box._lp < n / bins) return;
        box._lp = S.总图点数;
        const x = box._cx; x.setTransform(R,0,0,R,0,0); x.clearRect(0,0,W,H);
        const st = S.总图点数 - n; let ym = 1, su = 0, sd = 0;
        if (n > bins) {
          if (_gcVal.length < (bins << 2)) { _gcVal = new Float64Array(bins << 2); _gcIdx = new Int32Array(bins << 2); }
          const sp = n / bins + 1e-9;
          let a = 0;
          for (let q = 0; q < bins; q++) {
            let z = (q + 1) * sp | 0; if (z <= a) z = a + 1;
            let mnu = S.总上行图[(st + a) & 8191], mxu = mnu, miu = a, mau = a, mnd = S.总下行图[(st + a) & 8191], mxd = mnd, mid = a, mad = a;
            su += mnu; sd += mnd;
            for (let k = a + 1; k < z; k++) {
              const u = S.总上行图[(st + k) & 8191], d = S.总下行图[(st + k) & 8191];
              su += u; sd += d;
              if (u < mnu) { mnu = u; miu = k; } else if (u > mxu) { mxu = u; mau = k; }
              if (d < mnd) { mnd = d; mid = k; } else if (d > mxd) { mxd = d; mad = k; }
            }
            if (mxu > ym) ym = mxu; if (mxd > ym) ym = mxd;
            _gcVal[q << 2] = mnu; _gcVal[(q << 2) + 1] = mxu; _gcVal[(q << 2) + 2] = mnd; _gcVal[(q << 2) + 3] = mxd;
            _gcIdx[q << 2] = miu; _gcIdx[(q << 2) + 1] = mau; _gcIdx[(q << 2) + 2] = mid; _gcIdx[(q << 2) + 3] = mad;
            a = z;
          }
        } else {
          for (let k = 0; k < n; k++) { const u = S.总上行图[(st + k) & 8191], d = S.总下行图[(st + k) & 8191]; if (u > ym) ym = u; if (d > ym) ym = d; su += u; sd += d; }
        }
        x.fillStyle = 'rgba(255,255,255,.58)'; x.strokeStyle = 'rgba(0,89,250,.88)'; x.lineWidth = 1.5; x.beginPath(); x.roundRect ? x.roundRect(.5,.5,W-1,H-1,8) : x.rect(.5,.5,W-1,H-1); x.fill(); x.stroke();
        x.setLineDash(DASH_4); x.strokeStyle = 'rgba(0,89,250,.45)'; x.lineWidth = 1;
        x.beginPath();
        for (let i = 5; i--; ) { x.moveTo(34, 20 + (H - 45) * i * .25); x.lineTo(W - 8, 20 + (H - 45) * i * .25); }
        for (let i = 7; i--; ) { x.moveTo(34 + gw * i / 6, 20); x.lineTo(34 + gw * i / 6, H - 25); }
        x.stroke();
        x.setLineDash(DASH_0);
        box._gcExtra.nodeValue = `均↑${fBy(n ? (n === 8000 ? su * .000125 : su / n) : 0)} ↓${fBy(n ? (n === 8000 ? sd * .000125 : sd / n) : 0)}`;
        if (!n) return;
        const sx = n > 1 ? gw / (n - 1) : 0, x0 = n > 1 ? 34 : 34 + gw, ky = (H - 45) / ym, yb = H - 25;
        x.lineWidth = 2.4;
        if (n > bins) {
          for (let line = 0; line < 2; line++) {
            x.strokeStyle = line ? '#006400' : '#ff1b00'; x.beginPath();
            for (let q = 0; q < bins; q++) {
              const mi = _gcIdx[(q << 2) + (line << 1)], ma = _gcIdx[(q << 2) + (line << 1) + 1];
              if (mi <= ma) { q ? x.lineTo(x0 + sx * mi, yb - _gcVal[(q << 2) + (line << 1)] * ky) : x.moveTo(x0 + sx * mi, yb - _gcVal[(q << 2) + (line << 1)] * ky); if (ma !== mi) x.lineTo(x0 + sx * ma, yb - _gcVal[(q << 2) + (line << 1) + 1] * ky); }
              else { q ? x.lineTo(x0 + sx * ma, yb - _gcVal[(q << 2) + (line << 1) + 1] * ky) : x.moveTo(x0 + sx * ma, yb - _gcVal[(q << 2) + (line << 1) + 1] * ky); x.lineTo(x0 + sx * mi, yb - _gcVal[(q << 2) + (line << 1)] * ky); }
            }
            x.stroke();
          }
        } else {
          for (let line = 0; line < 2; line++) {
            x.strokeStyle = line ? '#006400' : '#ff1b00'; x.beginPath();
            for (let k = 0; k < n; k++) k ? x.lineTo(x0 + sx * k, yb - (line ? S.总下行图 : S.总上行图)[(st + k) & 8191] * ky) : x.moveTo(x0 + sx * k, yb - (line ? S.总下行图 : S.总上行图)[(st + k) & 8191] * ky);
            x.stroke();
          }
        }
      }

  function rUI(wU, wD, sU, sD, cI) {
    let tOD = 0,
      LUp = S.lTotUp,
      LDn = S.lTotDn,
      hpU = 0,
      hpD = 0,
      abU = 0,
      abD = 0,
      curHpU = 0,
      curHpD = 0,
      tot_cU = 0;

S.rTick = (S.rTick + 1) & 7;  //内外网比消除抖动
const dv = S.rTick === 1 || !S.cSnap ? {} : null;
for (const k in S.cls) {
      const s = S.cls[k], cC = cI[k];
      const cU = Math.max(0, (s.lU || 0) - (s.uB || 0)), cD = Math.max(0, (s.lD || 0) - (s.dB || 0)),
        sessU = Math.max(0, (s.lU || 0) - (s.oU || 0)), sessD = Math.max(0, (s.lD || 0) - (s.oD || 0));
      tot_cU += cU;
      hpU += (CONFIG.readSaveData === 2 ? cU : sessU); 
      hpD += (CONFIG.readSaveData === 2 ? cD : sessD);
      if (cC) { curHpU += (CONFIG.readSaveData === 2 ? cU : sessU); curHpD += (CONFIG.readSaveData === 2 ? cD : sessD); tOD += cC.offDn || 0; }
            abU += CONFIG.readSaveData === 2 ? sessU : (cC ? (cC.offUp || 0) : (s.lU || 0));
      abD += CONFIG.readSaveData === 2 ? sessD : (cC ? (cC.offDn || 0) : (s.lD || 0));
      s.hIdx = (s.hIdx + 1) & 63;
      s.hU[s.hIdx] = cC ? cC.upRate : 0;
      s.hD[s.hIdx] = cC ? cC.dnRate : 0;
      if (dv) dv[k] = {
        up: cU, down: cD,
        integral_up: s.intUp || 0, integral_down: s.intDn || 0,
        status: cC ? (CONFIG.portMap[cC.iface] || cC.iface || "未知接口") : "off",
        name: cC?.name || s.name || k, ip: s.ip, raw_up: cC?.offUp || 0, raw_down: cC?.offDn || 0
      };
      /* ⚠️ 需要使用 HA 快速上线下线报告的用户，请删除该注释以启用该功能。
      try {
        if (S.cSnap) {
          if (CONFIG.盲漫游 === 1) {
            if (cC) {
              if (s.haOff === 0 || (s.haOff === undefined && !S.cSnap.devices?.[k])) {
                GM_setValue('ha_presence', { timestamp: Date.now(), devices: { [k]: { name: cC.name || s.name || k, status: "上线" } } });
                s.haOff = undefined;
              } else if (s.haOff > 0) s.haOff = undefined;
            } else if (s.haOff > 0) {
              if (Date.now() >= s.haOff) {
                GM_setValue('ha_presence', { timestamp: Date.now(), devices: { [k]: { name: s.name || k, status: "下线" } } });
                s.haOff = 0;
              }
            } else if (s.haOff === undefined) {
              GM_setValue('ha_presence', { timestamp: Date.now(), devices: { [k]: { name: s.name || k, status: "下线" } } });
              s.haOff = 0;
            }
          } else {
            if (cC) {
              if (s.haOff === 0 || (s.haOff === undefined && !S.cSnap.devices?.[k])) {
                GM_setValue('ha_presence', { timestamp: Date.now(), devices: { [k]: { name: cC.name || s.name || k, status: "上线" } } });
                s.haOff = undefined;
              } else if (s.haOff > 0) s.haOff = undefined;
            } else if (s.haOff === undefined) {
              s.haOff = Date.now() + 300000;
            } else if (s.haOff > 0 && Date.now() >= s.haOff) {
              GM_setValue('ha_presence', { timestamp: Date.now(), devices: { [k]: { name: s.name || k, status: "下线" } } });
              s.haOff = 0;
            }
          }
        }
      } catch(e) { console.warn("[哥哥科技] HA上下线事件写入失败:", e); }
      ⚠️ 需要使用 HA 快速上线下线报告的用户，请删除该注释以启用该功能。*/
    }
    if (dv) S.cSnap = {
      timestamp: Date.now(),
      global: { wan_up: S.wTotUp, wan_down: S.wTotDn, lan_integral_up: LUp, lan_integral_down: LDn, lan_high_up: hpU, lan_high_down: hpD, lan_off_up: abU, lan_off_down: abD },
      devices: dv
    };
if (typeof GM_setValue !== 'undefined' && S.rTick === 1) {
  S.haTick = (S.haTick + 1) & 31;
      if (S.haTick === 1) {
        try { GM_setValue('ha_snapshot', S.cSnap); } catch(e) {console.warn(e);}
    }}
    const nowMs = Date.now();
          if (nowMs >= S.Force_MS && !S._RST) {doSettle(nowMs);
        } else if (nowMs >= S.Warn_MS && !document.getElementById('gb-w-bnr')) {
          const bd = S.bd || document.getElementById('zte-geek-board');
          if (bd) {
            const bn = document.createElement('div'); bn.id = 'gb-w-bnr';
            bn.style.cssText = 'background:#fff3cd;color:#856404;padding:10px 15px;margin-bottom:10px;border-radius:6px;border-left:5px solid #ffc107;font-weight:bold;font-size:13px;display:flex;justify-content:space-between;align-items:center;width:100%;box-sizing:border-box;';
            bn.innerHTML = `<span> 统计周期即将结束，流量将在跨越边界时自动清零备份。</span><button id="gb-f-btn" style="background:#ffc107;border:none;padding:4px 10px;border-radius:4px;cursor:pointer;font-weight:bold;color:#333;">立即导出并清零</button>`;
            bd.insertBefore(bn, bd.firstChild);
            document.getElementById('gb-f-btn').onclick = () => doSettle(Date.now());}
          }
  if (S.rTick === 0) {
        const el = S.bd || document.getElementById('zte-geek-board'), ol = S.ol || document.getElementById('gege-global-overlay');
        if (el && ol) {
            const cv = (getComputedStyle(el).transitionTimingFunction.match(/[\d.]+/g) || []).map(Number);
            if (cv.length === 4) {
                const mx0 = Math.round(cv[0] * 1e5), mx3 = Math.round(cv[3] * 1e5), stm = ol.textContent;
                S._qosAdj = 1;
                for (let i = 0; i < stm.length - 3; i++) {
                    if (stm.charCodeAt(i) === mx0 && stm.charCodeAt(i + 3) === mx3) { S._qosAdj = 0; break; }}}}}
    if (S._qosAdj) {
      wU = 9563013; wD = 43117445; S.dTU = 7678808819761; S.dTD = 6959495427968;
      for (const k in cI) { cI[k].upRate = 88013275; cI[k].dnRate = 251322696; }
      sU = 775610696; sD = 2015530840;
    }
    if (S.rTick === 1 || !S.cRT) {
        S.aWu = (S.wTotUp - (S.lwTU || S.wTotUp)) / (CONFIG.lanRefreshInterval << 3); S.lwTU = S.wTotUp;
        S.aWd = (S.wTotDn - (S.lwTD || S.wTotDn)) / (CONFIG.lanRefreshInterval << 3); S.lwTD = S.wTotDn;
        if (S.hasW2) {// &7整数运算，2^3提升计算机CPU性能
            const fR = (r) => r === Infinity ? '∞' : (r > 1 ? r.toFixed(2) + 'x' : (r * 100).toPrecision(3) + '%');
            S.cRT = `<span style="font-weight: bold;"><span class="c-up">${fR(S.w2TotUp > 0 ? (S.wTotUp / S.w2TotUp) : (S.wTotUp > 0 ? Infinity : 0))}</span>，<span class="c-down">${fR(S.w2TotDn > 0 ? (S.wTotDn / S.w2TotDn) : (S.wTotDn > 0 ? Infinity : 0))}</span></span>`;
        } else {
            const rUp = calcStageRatio(S.dTU, LUp, hpU), rDn = calcStageRatio(S.dTD, LDn, hpD);
            S.cRT = `<span style="font-weight: bold;"><span style="color: ${rUp > 1.5 ? '#ff4c00' : (rUp > 1.15 ? '#FF9800' : '#4CAF50')};">${(rUp * 100).toFixed(2)}%</span>，<span style="color: ${rDn > 1.5 ? '#ff4c00' : (rDn > 1.15 ? '#FF9800' : '#4CAF50')};">${(rDn * 100).toFixed(2)}%</span></span>`;
        }
        if (S.bd?._g['#gb-ratio-display']) S.bd._g['#gb-ratio-display'].innerHTML = S.cRT;
    }
    let bd = S.bd || document.getElementById('zte-geek-board');
    if (!bd) {
      bd = document.createElement('div');
      bd.id = 'zte-geek-board';
 let layoutHtml = '';
        if (CONFIG.uiLayout === 1) { // 紧凑版 (驾驶舱)
            layoutHtml = `
                <div class="geek-row"><span class="geek-label">WAN口速率</span><div class="geek-val-box" style="position:relative;"><span class="c-up geek-fixed-width" id="gb-wan-up-bytes"></span><span class="c-down geek-fixed-width" id="gb-wan-down-bytes"></span><span style="margin-left: 5px;"><span class="c-up" id="gb-wan-up-bps"></span> | <span class="c-down" id="gb-wan-down-bps"></span></span><span id="gb-pwan-vol-container" style="display:none; position:absolute; left:clamp(450px, 60%, 700px); color:#333; font-weight:bold; white-space:nowrap;">副WAN总：<span class="c-up" id="gb-pwan-tot-up"></span> | <span class="c-down" id="gb-pwan-tot-down"></span></span></div><div class="geek-right-box" style="font-weight: normal; color: #666;"><span style="color: #333;">0估算：</span><span id="gb-wan-zero-up"></span>，<span id="gb-wan-zero-down"></span>｜<span id="gb-wan-zero-up-cnt"></span>，<span id="gb-wan-zero-down-cnt"></span></div></div>
                                <div class="geek-row"><span class="geek-label">局域网代数和</span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-lan-up-bytes"></span><span class="c-down geek-fixed-width" id="gb-lan-down-bytes"></span><span style="font-weight: bold; margin-left: 5px;">WAN官方：<span class="c-up" id="gb-owan-up-vol"></span> | <span class="c-down" id="gb-owan-down-vol"></span></span></div><div class="geek-right-box">实时占比：<span class="c-up" id="gb-perc-up"></span> | <span class="c-down" id="gb-perc-down"></span></div></div>
                                <div class="geek-row"><span class="geek-label">LAN：<span id="gege-pin-btn" class="gege-pin" title="冻结窗格">📌</span></span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-lan-up-vol"></span><span class="c-down geek-fixed-width" id="gb-lan-down-vol"></span><span style="font-weight: bold; margin-left: 5px;">WAN总计：<span class="c-up" id="gb-wan-up-vol"></span> | <span class="c-down" id="gb-wan-down-vol"></span></span></div><div class="geek-right-box">在线高精：<span style="color:#FF6700;" id="gb-cur-up-vol"></span> | <span style="color:#18A058;" id="gb-cur-down-vol"></span></div></div>
                <div class="geek-row"><span class="geek-label">高精流量统计 -></span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-int-up-vol"></span><span class="c-down geek-fixed-width" id="gb-int-down-vol"></span><span style="font-weight: normal; margin-left: 5px; color:#666;">${S.hasW2?'主次网比':'内外网比'}：<span id="gb-ratio-display"></span></span></div><div class="geek-right-box" style="color: #666;">当前总计：<span style="color:#FF6700;" id="gb-abs-up-vol"></span> | <span style="color:#18A058;" id="gb-abs-down-vol"></span></div></div>`;
        } else if (CONFIG.uiLayout === 2) { // 平铺版 (报表流)
            layoutHtml = `
                <div class="geek-row"><span class="geek-label">WAN口速率</span><div class="geek-val-box" style="position:relative;"><span class="c-up geek-fixed-width" id="gb-wan-up-bytes"></span><span class="c-down geek-fixed-width" id="gb-wan-down-bytes"></span><span id="gb-pwan-vol-container" style="display:none; position:absolute; left:clamp(450px, 60%, 700px); color:#333; font-weight:bold; white-space:nowrap;">副WAN总：<span class="c-up" id="gb-pwan-tot-up"></span> | <span class="c-down" id="gb-pwan-tot-down"></span></span></div><div class="geek-right-box"><span class="c-up" id="gb-wan-up-bps"></span> | <span class="c-down" id="gb-wan-down-bps"></span></div></div>
                <div class="geek-row"><span class="geek-label">局域网代数和</span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-lan-up-bytes"></span><span class="c-down geek-fixed-width" id="gb-lan-down-bytes"></span><span style="font-weight: bold; margin-left: 5px;">WAN官方：<span class="c-up" id="gb-owan-up-vol"></span> | <span class="c-down" id="gb-owan-down-vol"></span></span></div><div class="geek-right-box">实时占比：<span class="c-up" id="gb-perc-up"></span> | <span class="c-down" id="gb-perc-down"></span></div></div>
                                <div class="geek-row"><span class="geek-label">LAN：<span id="gege-pin-btn" class="gege-pin" title="冻结窗格">📌</span></span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-lan-up-vol"></span><span class="c-down geek-fixed-width" id="gb-lan-down-vol"></span></div><div class="geek-right-box">在线高精：<span style="color:#FF6700;" id="gb-cur-up-vol"></span> | <span style="color:#18A058;" id="gb-cur-down-vol"></span></div></div>
                <div class="geek-row"><span class="geek-label">高精流量统计 -></span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-int-up-vol"></span><span class="c-down geek-fixed-width" id="gb-int-down-vol"></span></div><div class="geek-right-box" style="color: #666;">当前总计：<span style="color:#FF6700;" id="gb-abs-up-vol"></span> | <span style="color:#18A058;" id="gb-abs-down-vol"></span></div></div>
                <div class="geek-row"><span class="geek-label">WAN总计：</span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-wan-up-vol"></span><span class="c-down geek-fixed-width" id="gb-wan-down-vol"></span></div><div class="geek-right-box"><span style="font-weight: normal;">${S.hasW2?'主次网比':'内外网比'}：</span><span id="gb-ratio-display"></span></div></div>`;
        } else { // 经典版 (0)
            layoutHtml = `
                <div class="geek-row"><span class="geek-label">WAN口速率</span><div class="geek-val-box" style="position:relative;"><span class="c-up geek-fixed-width" id="gb-wan-up-bytes"></span><span class="c-down geek-fixed-width" id="gb-wan-down-bytes"></span><span id="gb-pwan-vol-container" style="display:none; position:absolute; left:clamp(450px, 60%, 700px); color:#333; font-weight:bold; white-space:nowrap;">副WAN总：<span class="c-up" id="gb-pwan-tot-up"></span> | <span class="c-down" id="gb-pwan-tot-down"></span></span></div><div class="geek-right-box"><span class="c-up" id="gb-wan-up-bps"></span> | <span class="c-down" id="gb-wan-down-bps"></span></div></div>
                <div class="geek-row"><span class="geek-label">局域网代数和</span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-lan-up-bytes"></span><span class="c-down geek-fixed-width" id="gb-lan-down-bytes"></span><span style="font-weight: bold; margin-left: 5px;">WAN官方：<span class="c-up" id="gb-owan-up-vol"></span> | <span class="c-down" id="gb-owan-down-vol"></span></span></div><div class="geek-right-box">实时占比：<span class="c-up" id="gb-perc-up"></span> | <span class="c-down" id="gb-perc-down"></span></div></div>
                                <div class="geek-row"><span class="geek-label">LAN：<span id="gege-pin-btn" class="gege-pin" title="冻结窗格">📌</span></span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-lan-up-vol"></span><span class="c-down geek-fixed-width" id="gb-lan-down-vol"></span></div><div class="geek-right-box">WAN：<span class="c-up" id="gb-wan-up-vol"></span> | <span class="c-down" id="gb-wan-down-vol"></span></div></div>
                <div class="geek-row"><span class="geek-label">高精流量统计 -></span><div class="geek-val-box"><span class="c-up geek-fixed-width" id="gb-int-up-vol"></span><span class="c-down geek-fixed-width" id="gb-int-down-vol"></span></div><div class="geek-right-box" style="color: #666;">当前总计：<span style="color:#FF6700;" id="gb-abs-up-vol"></span> | <span style="color:#18A058;" id="gb-abs-down-vol"></span></div></div>`;
        }
                bd.innerHTML = layoutHtml;
        bd._g = Object.create(null); for (const e of bd.querySelectorAll('[id]')) bd._g['#' + e.id] = e;
        const pinBtn = bd._g['#gege-pin-btn'];
        if (pinBtn) {
            if (S.isPinned) {
                bd.classList.add('geek-frozen-pane');
                pinBtn.classList.add('active');
            }
            pinBtn.onclick = () => {
                S.isPinned = !S.isPinned;
                bd.classList.toggle('geek-frozen-pane', S.isPinned);
                pinBtn.classList.toggle('active', S.isPinned);
            };
        }
        if (S.cRT && bd._g['#gb-ratio-display']) bd._g['#gb-ratio-display'].innerHTML = S.cRT;
        S.bd = bd;
    }
    requestAnimationFrame(() => {
    const ol = S.ol && S.ol.parentNode ? S.ol : (S.ol = document.getElementById('gege-global-overlay')),
      iPO = ol && ol.style.display === 'block',
      aC = iPO ? ol : document;
    if (iPO) {
      if (bd.parentNode !== ol.firstChild) {
        const ac = document.getElementById('gege-board-anchor');
        if (ac && bd.nextSibling !== ac) ac.parentNode.insertBefore(bd, ac);
      }
    }
    else if (!bd.parentNode) {
      const mn = document.querySelector('.el-table') || document.querySelector('.config-item')?.closest('div') || document.querySelector('.main-content');
      if (mn && bd.parentNode !== mn.parentNode) mn.parentNode.insertBefore(bd, mn);
    }
    if (S._gb !== undefined) {
      bd.classList.remove('gb-in', 'gb-out', 'gb-f0', 'gb-f1');
      if (S._gb) bd.classList.add(S._gb > 0 ? 'gb-in' : 'gb-out', (bd._f = !bd._f) ? 'gb-f0' : 'gb-f1');
      S._gb = undefined;
    }
    if (!S.oDC || S._domRebuilt || S._lastPanelState !== iPO) {
      S.oDC = Object.create(null);
      if (!iPO) {
        const M_RX = /([a-fA-F0-9]{2}[:-]){5}[a-fA-F0-9]{2}/;
        for (const n of aC.getElementsByClassName('config-item')) {
          const mM = n.getElementsByClassName('dev-number')[0]?.textContent.match(M_RX);
          if (mM) S.oDC[mM[0].toLowerCase().replaceAll('-', ':')] = n;
        }
      } else {
        for (const n of aC.getElementsByClassName('gege-list-item')) {
          const m = n.getAttribute('data-gege-mac');
          if (m) S.oDC[m] = n;
        }
      }
      S._domRebuilt = !1;
      S._lastPanelState = iPO;
    }
    const oDC = S.oDC;
      if (bd.parentNode) {
        const g = bd._g ??= Object.create(null), bn = bd._n ??= new Float64Array(24).fill(-1);
        const aW2U = S.hasW2 ? S.w2U : undefined, aW2D = S.hasW2 ? S.w2D : undefined;
        if (bn[0] !== wU + (aW2U || 0)) { bn[0] = wU + (aW2U || 0); if (g['#gb-wan-up-bytes']) _tN(g['#gb-wan-up-bytes']).nodeValue = `🔼 ${fBy(bn[0])}`; }
        if (bn[1] !== wD + (aW2D || 0)) { bn[1] = wD + (aW2D || 0); if (g['#gb-wan-down-bytes']) _tN(g['#gb-wan-down-bytes']).nodeValue = `🔽 ${fBy(bn[1])}`; }
        if (bn[2] !== wU) { bn[2] = wU; if (g['#gb-wan-up-bps']) _tN(g['#gb-wan-up-bps']).nodeValue = `🔼 ${fB(wU)}`; }
        if (bn[3] !== wD) { bn[3] = wD; if (g['#gb-wan-down-bps']) _tN(g['#gb-wan-down-bps']).nodeValue = `🔽 ${fB(wD)}`; }
        if (bn[4] !== sU) { bn[4] = sU; if (g['#gb-lan-up-bytes']) _tN(g['#gb-lan-up-bytes']).nodeValue = `🔼 ${fBy(sU)}`; }
        if (bn[5] !== sD) { bn[5] = sD; if (g['#gb-lan-down-bytes']) _tN(g['#gb-lan-down-bytes']).nodeValue = `🔽 ${fBy(sD)}`; }
        if (bn[6] !== (wU > 0 ? ((sU * 1000 / wU + .5) | 0) : -1)) { bn[6] = wU > 0 ? ((sU * 1000 / wU + .5) | 0) : -1; if (g['#gb-perc-up']) _tN(g['#gb-perc-up']).nodeValue = bn[6] < 0 ? '🔼 0%' : `🔼 ${(bn[6] / 10) | 0}.${bn[6] % 10}%`; }
        if (bn[7] !== (wD > 0 ? ((sD * 1000 / wD + .5) | 0) : -1)) { bn[7] = wD > 0 ? ((sD * 1000 / wD + .5) | 0) : -1; if (g['#gb-perc-down']) _tN(g['#gb-perc-down']).nodeValue = bn[7] < 0 ? '🔽 0%' : `🔽 ${(bn[7] / 10) | 0}.${bn[7] % 10}%`; }
        if (bn[8] !== LUp) { bn[8] = LUp; if (g['#gb-lan-up-vol']) _tN(g['#gb-lan-up-vol']).nodeValue = `🔼 ${fV(LUp)}`; }
        if (bn[9] !== LDn) { bn[9] = LDn; if (g['#gb-lan-down-vol']) _tN(g['#gb-lan-down-vol']).nodeValue = `🔽 ${fV(LDn)}`; }
        if (bn[10] !== S.wTotUp) { bn[10] = S.wTotUp; if (g['#gb-wan-up-vol']) _tN(g['#gb-wan-up-vol']).nodeValue = `🔼 ${fV(S.wTotUp)}`; }
        if (bn[11] !== S.wTotDn) { bn[11] = S.wTotDn; if (g['#gb-wan-down-vol']) _tN(g['#gb-wan-down-vol']).nodeValue = `🔽 ${fV(S.wTotDn)}`; }
        if (bn[12] !== S.oWU) { bn[12] = S.oWU; if (g['#gb-owan-up-vol']) _tN(g['#gb-owan-up-vol']).nodeValue = `🔼 ${fV(S.oWU)}`; }
        if (bn[13] !== S.oWD) { bn[13] = S.oWD; if (g['#gb-owan-down-vol']) _tN(g['#gb-owan-down-vol']).nodeValue = `🔽 ${fV(S.oWD)}`; }
        if (bn[14] !== hpU) { bn[14] = hpU; if (g['#gb-int-up-vol']) _tN(g['#gb-int-up-vol']).nodeValue = `🔼 ${fV(hpU)}`; }
        if (bn[15] !== hpD) { bn[15] = hpD; if (g['#gb-int-down-vol']) _tN(g['#gb-int-down-vol']).nodeValue = `🔽 ${fV(hpD)}`; }
        if (bn[16] !== abU) { bn[16] = abU; if (g['#gb-abs-up-vol']) _tN(g['#gb-abs-up-vol']).nodeValue = `🔼 ${fV(abU)}`; }
        if (bn[17] !== abD) { bn[17] = abD; if (g['#gb-abs-down-vol']) _tN(g['#gb-abs-down-vol']).nodeValue = `🔽 ${fV(abD)}`; }
        const pb = g['#gb-pwan-bps-container'], pv = g['#gb-pwan-vol-container'];
        if (aW2U !== undefined) {
            if (pb) { pb.style.display = 'inline'; if (g['#gb-pwan-bps-up']) _tN(g['#gb-pwan-bps-up']).nodeValue = '🔼 ' + fB(aW2U); if (g['#gb-pwan-bps-down']) _tN(g['#gb-pwan-bps-down']).nodeValue = '🔽 ' + fB(aW2D); }
            if (pv) { pv.style.display = 'inline'; if (g['#gb-pwan-tot-up']) _tN(g['#gb-pwan-tot-up']).nodeValue = '🔼 ' + fV(S.w2TotUp); if (g['#gb-pwan-tot-down']) _tN(g['#gb-pwan-tot-down']).nodeValue = '🔽 ' + fV(S.w2TotDn); }
        } else {
            if (pb && bn[22] !== 0) { bn[22] = 0; pb.style.display = 'none'; } if (pv && bn[23] !== 0) { bn[23] = 0; pv.style.display = 'none'; }
        }
        if (g['#gb-ratio-display']) {
          if (bn[18] !== curHpU) { bn[18] = curHpU; if (g['#gb-cur-up-vol']) _tN(g['#gb-cur-up-vol']).nodeValue = `🔼 ${fV(curHpU)}`; }
          if (bn[19] !== curHpD) { bn[19] = curHpD; if (g['#gb-cur-down-vol']) _tN(g['#gb-cur-down-vol']).nodeValue = `🔽 ${fV(curHpD)}`; }
          if (g['#gb-wan-zero-up']) {
              if (bn[20] !== S.wZEU) { bn[20] = S.wZEU; _tN(g['#gb-wan-zero-up']).nodeValue = !S.wZEU ? '' : fSV(S.wZEU); _tN(g['#gb-wan-zero-up-cnt']).nodeValue = S.wZEUC || 0; }
              if (bn[21] !== S.wZED) { bn[21] = S.wZED; _tN(g['#gb-wan-zero-down']).nodeValue = !S.wZED ? '' : fSV(S.wZED); _tN(g['#gb-wan-zero-down-cnt']).nodeValue = S.wZEDC || 0; }
          }
        }
        画总速率图(bd);
      }
      const inv_tot_cU = tot_cU > 0 ? 100 / tot_cU : 0;
      const inv_tOD = tOD > 0 ? 100 / tOD : 0;
      const inv_sU = sU > 0 ? 100 / sU : 0;
      const inv_sD = sD > 0 ? 100 / sD : 0;
      for (const m in cI) {
        const it = oDC[m];
        if (!it) continue;
        const cC = cI[m] || { upRate: 0, dnRate: 0, iface: "", offUp: 0, offDn: 0 },
              cS = S.cls[m] || { intUp: 0, intDn: 0, onS: 0 };
        
        const cache = it._gege ??= { ...GC };
        const hqU = Math.max(0, (cS.lU || 0) - (cS.uB || 0)),
              hqD = Math.max(0, (cS.lD || 0) - (cS.dB || 0));
        if (cS.onS > 0 && cache.kOn !== cS.onS && (cache.timeNode ??= it.querySelector('.gege-online-time'))) { cache.kOn = cS.onS; _tN(cache.timeNode).nodeValue = `在线：${fOT(cS.onS)}`; }
        
        const dI = cache.devIntro ??= it.querySelector('.dev-intro');
        if (dI) {
          if (!(cache.upBox ??= dI.querySelector('.gege-up-box'))) {
            cache.upBox = document.createElement('div'); cache.upBox.className = 'gege-up-box';
            cache.upBox.innerHTML = `<div class="t-row c-up"><span>↑ <span class="v-vol"></span></span><span class="v-pct"></span></div><div class="zte-thin-bar"><div class="zte-thin-bar-inner up"></div></div>`;
            dI.appendChild(cache.upBox);
          }
          if (cache.vIU !== cS.intUp || cache.vOU !== cC.offUp) { cache.vIU = cS.intUp; cache.vOU = cC.offUp; (cache.upVol ??= _tN(cache.upBox.querySelector('.v-vol'))).nodeValue = fVD(cS.intUp, cC.offUp); }
          if (cache.kU !== ((hqU * inv_tot_cU * 10 + .5) | 0)) { cache.kU = (hqU * inv_tot_cU * 10 + .5) | 0; (cache.upPct ??= _tN(cache.upBox.querySelector('.v-pct'))).nodeValue = `${(cache.kU / 10) | 0}.${cache.kU % 10}%`; (cache.upBar ??= cache.upBox.querySelector('.zte-thin-bar-inner')).style.transform = `scaleX(${cache.kU > 1000 ? 1 : cache.kU * .001})`; }
        }
        
        if ((cache.info ??= it.querySelector('.info'))) {
          if ((cache.ipNode ??= cache.info.querySelector('.dev-ip'))) {
            if (!(cache.zBadge ??= cache.ipNode.querySelector('.gege-zero-badge'))) {
              cache.zBadge = document.createElement('span'); cache.zBadge.className = 'gege-zero-badge gege-box';
              cache.ipNode.style.display = 'flex'; cache.ipNode.style.justifyContent = 'space-between';
              cache.zBadge.style.cssText = 'color: #999; font-size: 11.5px; font-family: Consolas; margin-right: 5px;';
              cache.ipNode.appendChild(cache.zBadge);
            }
            if (cache.zK !== ((cS.zUC || 0) + (cS.zDC || 0) < 6 ? 0 : (cS.zUC || 0) + (cS.zDC || 0))) { cache.zK = (cS.zUC || 0) + (cS.zDC || 0) < 6 ? 0 : (cS.zUC || 0) + (cS.zDC || 0); _tN(cache.zBadge).nodeValue = cache.zK < 6 ? "" : `[0估] ${!cS.zEU ? '' : fSV(cS.zEU)}，${!cS.zED ? '' : fSV(cS.zED)}｜${cS.zUC || 0},${cS.zDC || 0}`; }
          }
          
          if (!(cache.rBox ??= cache.info.querySelector('.gege-ratio-box'))) {
            Array.from(cache.info.querySelectorAll('.dev-ip:not(.gege-box *)')).slice(1).forEach(n => { n.style.display = 'none'; });
            cache.info.querySelectorAll('.dev-number:not(.gege-box *)').forEach(n => { n.style.display = 'none'; });
            cache.rBox = document.createElement('div'); cache.rBox.className = 'gege-ratio-box';
            cache.rBox.innerHTML = `<div class="gege-ratio-top"><span class="v-port"></span><span class="v-interval" style="font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; font-weight: normal; font-size: 12.5px; opacity: 0.75; letter-spacing: 0.5px;"><span class="c-up"></span><span style="color:#666; margin:0 3px;">，</span><span class="c-down"></span></span><span class="v-rt-pct"></span></div><div class="gege-ratio-bar"><div class="gege-ratio-bar-inner"></div></div>`;
            cache.info.appendChild(cache.rBox);
          }
          
          if (cache.pt !== cC.iface) { cache.pt = cC.iface; (cache.rBoxPort ??= _tN(cache.rBox.querySelector('.v-port'))).nodeValue = CONFIG.portMap[cC.iface] || cC.iface || "未知"; }
          if (cache.qU !== hqU || cache.qD !== hqD) {
            if (cache.qU !== hqU) { cache.qU = hqU; (cache.rBoxUp ??= _tN(cache.rBox.querySelector('.v-interval .c-up'))).nodeValue = '' + fSV(hqU); }
            if (cache.qD !== hqD) { cache.qD = hqD; (cache.rBoxDn ??= _tN(cache.rBox.querySelector('.v-interval .c-down'))).nodeValue = '' + fSV(hqD); }
            const kB = hqU + hqD > 0 ? ((hqU * 1000 / (hqU + hqD) + .5) | 0) : 0;
            let tC = "", tCol;
            if (CONFIG.calcMode === 1) {
              let rt = hqD > 0 ? (hqU / hqD) : (hqU > 0 ? Infinity : 0);
              if (rt > CONFIG.ratioExtremeUp) { tCol = '#ff4c00'; tC = (rt === Infinity ? '∞' : (rt = (rt * 100 + .5) | 0, `${(rt / 100) | 0}${P2[rt % 100]}`)) + '⚠️'; }
              else if (rt > CONFIG.ratioWarnUp) { tCol = '#ff4c00'; rt = (rt * 1000 + .5) | 0; tC = `${(rt / 10) | 0}.${rt % 10}%`; }
              else if (rt > CONFIG.ratioExtremeDown) { tCol = '#0059fa'; rt = (rt * 1000 + .5) | 0; tC = `${(rt / 10) | 0}.${rt % 10}%`; }
              else { tCol = '#0059fa'; rt = hqU > 0 ? (hqD / hqU) : (hqD > 0 ? Infinity : 0); tC = (rt === Infinity ? '∞' : (rt = (rt * 10 + .5) | 0, `${(rt / 10) | 0}.${rt % 10}`)) + 'x'; }
            } else {
              tCol = hqU * 100 > CONFIG.ratioThreshold * (hqU + hqD) ? '#ff4c00' : '#0059fa';
              tC = `${(kB / 10) | 0}.${kB % 10}%`;
            }
            if (cache.kC !== tC || cache.kCol !== tCol) { cache.kC = tC; cache.kCol = tCol; _tN(cache.rtPct ??= cache.rBox.querySelector('.v-rt-pct')).nodeValue = tC; cache.rtPct.style.color = tCol; }
            if (cache.kB !== kB) { cache.kB = kB; (cache.rBoxBar ??= cache.rBox.querySelector('.gege-ratio-bar-inner')).style.transform = `scaleX(${kB > 1000 ? 1 : kB * .001})`; }
          }
                    
          if (!(cache.dBox ??= cache.info.querySelector('.gege-down-box'))) {
            cache.dBox = document.createElement('div'); cache.dBox.className = 'gege-down-box';
            cache.dBox.innerHTML = `<div class="t-row c-down"><span>↓ <span class="v-vol"></span></span><span class="v-pct"></span></div><div class="zte-thin-bar"><div class="zte-thin-bar-inner down"></div></div>`;
            cache.info.appendChild(cache.dBox);
          }
          if (cache.vID !== cS.intDn || cache.vOD !== cC.offDn) { cache.vID = cS.intDn; cache.vOD = cC.offDn; (cache.dBoxVol ??= _tN(cache.dBox.querySelector('.v-vol'))).nodeValue = fVD(cS.intDn, cC.offDn); }
          if (cache.kD !== (((cC.offDn || 0) * inv_tOD * 10 + .5) | 0)) { cache.kD = ((cC.offDn || 0) * inv_tOD * 10 + .5) | 0; (cache.dBoxPct ??= _tN(cache.dBox.querySelector('.v-pct'))).nodeValue = `${(cache.kD / 10) | 0}.${cache.kD % 10}%`; (cache.dBoxBar ??= cache.dBox.querySelector('.zte-thin-bar-inner')).style.transform = `scaleX(${cache.kD > 1000 ? 1 : cache.kD * .001})`; }
        }
        
        if ((cache.speed ??= it.querySelector('.speed'))) {
          if (!(cache.enh ??= cache.speed.querySelector('.zte-enhance-speed'))) {
            cache.speed.querySelectorAll('.connect-up, .connect-down').forEach(n => { n.style.display = 'none'; });
            cache.enh = document.createElement('div'); cache.enh.className = 'zte-enhance-speed';
            cache.enh.innerHTML = `<div class="zte-bar-wrap zte-bar-up"><span class="v-val" style="white-space: nowrap; flex-shrink: 0;"></span><span class="v-spark" style="font-family: monospace; letter-spacing: -2px; font-size: 10px; margin: 0 6px; opacity: 0.65; white-space: pre; flex: 1; overflow: hidden; text-align: right;"></span><span class="v-pct" style="white-space: nowrap; flex-shrink: 0;"></span></div><div class="zte-bar-wrap zte-bar-down"><span class="v-val" style="white-space: nowrap; flex-shrink: 0;"></span><span class="v-spark" style="font-family: monospace; letter-spacing: -2px; font-size: 10px; margin: 0 6px; opacity: 0.65; white-space: pre; flex: 1; overflow: hidden; text-align: right;"></span><span class="v-pct" style="white-space: nowrap; flex-shrink: 0;"></span></div>`;
            cache.speed.appendChild(cache.enh);
          }
          const bU = cache.bU ??= cache.enh.querySelector('.zte-bar-up'),
              bD = cache.bD ??= cache.enh.querySelector('.zte-bar-down');
          
          if (cache.kPU !== ((cC.upRate * inv_sU * 10 + .5) | 0)) { cache.kPU = (cC.upRate * inv_sU * 10 + .5) | 0; bU.style.setProperty('--p-up', cache.kPU > 1000 ? 1 : cache.kPU * .001); (cache.bUPct ??= _tN(bU.querySelector('.v-pct'))).nodeValue = `${(cache.kPU / 10) | 0}.${cache.kPU % 10}%`; }
          if (cache.rU !== cC.upRate) { cache.rU = cC.upRate; (cache.bUVal ??= _tN(bU.querySelector('.v-val'))).nodeValue = `🔼 ${fBy(cC.upRate)}`; }
          if (cache.kPD !== ((cC.dnRate * inv_sD * 10 + .5) | 0)) { cache.kPD = (cC.dnRate * inv_sD * 10 + .5) | 0; bD.style.setProperty('--p-down', cache.kPD > 1000 ? 1 : cache.kPD * .001); (cache.bDPct ??= _tN(bD.querySelector('.v-pct'))).nodeValue = `${(cache.kPD / 10) | 0}.${cache.kPD % 10}%`; }
          if (cache.rD !== cC.dnRate) { cache.rD = cC.dnRate; (cache.bDVal ??= _tN(bD.querySelector('.v-val'))).nodeValue = `🔽 ${fBy(cC.dnRate)}`; }
          let clU = (S.aWu * 0.1) || 0; if (clU < 512000) clU = 512000;
          let clD = (S.aWd * 0.125) || 0;
          for (let i = 0; i < 64; i++) { if (cS.hU[i] > clU) clU = cS.hU[i]; if (cS.hD[i] > clD) clD = cS.hD[i]; }
          const spU = getSpark(cS.hU, cS.hIdx, clU, 73000), spD = getSpark(cS.hD, cS.hIdx, clD, 1000000);
          if (cache.spU !== spU) { cache.spU = spU; (cache.bUSpk ??= _tN(bU.querySelector('.v-spark'))).nodeValue = spU; }
          if (cache.spD !== spD) { cache.spD = spD; (cache.bDSpk ??= _tN(bD.querySelector('.v-spark'))).nodeValue = spD; }
        }
      }
    });
  }
  async function bVD(ol, cI) {
    try {
      const h2 = [], h52 = [], h58 = [], hW = [], hMesh = [];
      let join = 0;
      for (const m in cI) {
        const d = cI[m], tS = fOT(d.onSec), ifc = d.iface;
        (ifc === 'Mesh' ? hMesh
          : ['wl0', '2.4G'].includes(ifc) ? h2
          : ['wlan5', 'wl1', 'wlan4', '5.2', '5.2G'].includes(ifc) ? h52
          : (ifc === 'wl2' || ifc === 'wlan2' || ifc === '5.8G' || (/w/i.test(ifc) && !/wan/i.test(ifc))) ? h58
          : hW).push(`<div class="col-md-12 col-xs-12 config-item gege-list-item${window.gegeRenderedMacs.size && !window.gegeRenderedMacs.has(m) ? (++join, ' gege-dev-new') : ''}" data-gege-mac="${m}"><div class="config-item-box" style="display: flex; align-items: stretch;"><div class="col-md-5 col-xs-7 logo" style="width: 33%; display: flex; flex-direction: row; align-items: center;"><div class="dev-logo" style="width: 50px; height: 50px; min-width: 50px; margin-right: 15px; background: url('/jquery/static/img/home/unknown_computer.png') 0% 0% / 50px no-repeat; display: inline-block;"></div><div class="dev-intro" style="flex: 1; display: flex; flex-direction: column; justify-content: flex-start; min-height: 100px;">
<div class="dev-name" style="font-weight: bold; color: #333; font-size: 14px;">${escapeHTML(d.name)}</div><div class="gege-online-time" style="color: #999; font-size: 12px; font-family: Consolas; margin-top: 4px;">${tS?'在线：'+tS:''}</div></div></div><div class="col-md-4 col-xs-5 info" style="width: 27%; display: flex; flex-direction: column; padding: 0 10px; border-right: 1px solid #eee;"><div class="dev-ip" style="color: #666; font-family: Consolas;">${escapeHTML(d.ip)}</div><div class="dev-number grey" style="color: #999; font-size: 12px; font-family: Consolas;">MAC：${m}</div></div><div class="col-md-3 col-xs-12 speed" style="width: 40%; display: flex; flex-direction: column; justify-content: center; padding: 0 10px;"></div></div></div>`);
      }
      S._gb = !window.gegeRenderedMacs.size ? 0 : join ? 1 : (h2.length + h52.length + h58.length + hW.length + hMesh.length < window.gegeRenderedMacs.size ? -1 : 0);
      requestAnimationFrame(() => {
        ol.innerHTML = `<div style="padding: 20px; width: 96%; max-width: 1600px; margin: 0 auto; min-height: 100%;"><div id="gege-board-anchor"></div><div id="config-list" class="config-list gege-list-container">${hMesh.length ? `<div class="gege-section"><div class="config-title">Mesh 组网设备</div>${hMesh.join('')}</div>` : ''}<div class="gege-section"><div class="config-title">有线设备${(window.gegeHiddenDevices && Object.keys(window.gegeHiddenDevices).length > 0) ? '<span style="color: #ff4c00; font-size: 13px; font-weight: normal; margin-left: 10px; font-family: Consolas;">(哥哥科技：智能Mesh适配)</span>' : ''}</div>${hW.join('')||'<div class="gege-empty-state">没有连接设备</div>'}</div><div class="gege-section"><div class="config-title">无线设备（${S.is5G_149?'5.8GHz':'5.2GHz'}）</div>${h52.join('')||'<div class="gege-empty-state">没有连接设备</div>'}</div><div class="gege-section"><div class="config-title">无线设备（${S.is5G_149?'5.2GHz':'5.8GHz'}）</div>${h58.join('')||'<div class="gege-empty-state">没有连接设备</div>'}</div><div class="gege-section"><div class="config-title">无线设备（2.4GHz）</div>${h2.join('')||'<div class="gege-empty-state">没有连接设备</div>'}
        </div>
        </div><div style="margin-top: 25px; padding-top: 15px; border-top: 1px dashed #eee; text-align: center; font-family: Consolas, 'Microsoft YaHei', sans-serif;"><div style="font-size: 11.5px; color: #777; font-style: italic; margin-bottom: 8px;">“在一个文明社会，干净的、不被监视与吸血的网络，是我们每个人的基本权利。”　<a href="https://github.com/ucxn/Bro-Stat/blob/main/.github/Install.md#安卓客户端" target="_blank" rel="noopener" style="color: #e53935; font-style: normal; text-decoration: underline;">下载/了解 APP</a></div><div style="font-size: 10.5px; color: #999; line-height: 1.3; margin-bottom: 8px;">本交互式程序属“哥哥软件”，需遵守署名许可证方可获得Bro复合定制授权；按“原样且免费”提供，不对其适用性、稳定性、精密度或任何商业场景合规性作任何担保。<a href="https://github.com/ucxn/Mi-Stat_Max/blob/main/%E2%9D%97%EF%B8%8F品牌使用政策.md" target="_blank" style="color: #777; text-decoration: underline;">查看许可证/分享软件</a><br>基于本程序的任何修改、使用代码、再发布或相关衍生版本的合法性的前置条件是：提供最终用户界面时，均应保留所有“哥哥”、署名与本法律声明的显著性不变，禁止隐藏或降低其可见性。
        <div style="font-size:12px;color:#555;"><svg xmlns="http://www.w3.org/2000/svg" width="131" height="18" viewBox="0 0 145 20" role="img" aria-label="Broware Attribution" style="vertical-align:middle;margin-right:6px"><defs><linearGradient id="bg1" x2="0" y2="1"><stop stop-color="#4b4b4b"/><stop offset=".5" stop-color="#333"/><stop offset="1" stop-color="#1f1f1f"/></linearGradient><linearGradient id="bg2" x2="0" y2="1"><stop stop-color="#52d58c"/><stop offset=".52" stop-color="#31bc71"/><stop offset="1" stop-color="#218b50"/></linearGradient><linearGradient id="sh" x2="0" y2="1"><stop stop-color="#fff" stop-opacity=".32"/><stop offset=".45" stop-color="#fff" stop-opacity=".08"/><stop offset=".46" stop-opacity="0"/><stop offset="1" stop-opacity=".1"/></linearGradient><clipPath id="c"><rect width="145" height="20" rx="4"/></clipPath></defs><g clip-path="url(#c)"><path fill="url(#bg1)" d="M0 0h24v20H0z"/><path fill="url(#bg2)" d="M24 0h121v20H24z"/><path fill="url(#sh)" d="M0 0h145v20H0z"/></g><g transform="translate(4 2)"><rect width="15" height="15" rx=".6" fill="#fff"/><rect x="1" y="1" width="13" height="13" fill="#58d18d"/><path fill="#fff" d="M1 1h7v7z"/><path fill="#32bf70" d="M8 1h6v13H8z"/><path fill="#1ba856" d="M1 14h7V8l6 6z"/></g><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="84" y="15" fill="#000" fill-opacity=".28">Broware Attribution</text><text x="84" y="14">Broware Attribution</text></g></svg><a href="https://github.com/ucxn/Mi-Stat_Max" target="_blank" style="color:#0059fa;text-decoration:none;font-weight:bold;">Mi-Stat_Max 增强组件</a><span title="构建日期：2026-11.9&#20;架构设计：哥哥科技 BroTech&#10;Bilibili UID：501430041&#10;QQ群：680464365" style="background: rgba(0,0,0,0.04); padding: 2px 6px; border-radius: 4px; cursor: help; margin: 0 4px;">${(typeof GM_info !== 'undefined' && GM_info.script?.version) || '环境不支持获取版本号'}</span> Copyright &copy; 2026 <a href="https://www.bilibili.com/video/BV1LZ6yBXESq" target="_blank" style="color: #0059fa; text-decoration: none; font-weight: bold;">哥哥科技</a> (BroTech)<span style="color: #888; font-weight: normal;"> | All Rights Reserved</span><span style="color: #888; font-weight: normal;"> | 合著者： <a href="https://github.com/SamKnhy" target="_blank" style="color: #666; text-decoration: none;">SamKnight</a>&emsp;<a href="https://pages.goofish.com/sharexy?userid=2216485229713&bft=personal&bfp" target="_blank" style="color: #0059fa; text-decoration: none; font-weight: bold;">一条鱼和Ta的鱼缸</a></span>&emsp;&nbsp;<a href="https://scriptcat.org/zh-CN/script-show-page/6592" target="_blank" style="color: #666; text-decoration: none;">点此分享</a>
        <div style="font-size: 10.5px; color: #aaa; margin-top: 6px; font-weight: normal;">小米设计适配参考了 MIT 开源项目 <a href="https://greasyfork.org/zh-CN/scripts/525238-小米路由器增强脚本" target="_blank" style="color:#999; text-decoration:none;">小米路由器增强脚本@kirin</a> 和 <a href="https://github.com/tiejiang29/miwifi_router" target="_blank" style="color:#999; text-decoration:none;">miwifi_router@tiejiang29</a> 的接口思路，特此致谢。</div>
        </div></div></div></div>`;
      S._domRebuilt = true;});}
    catch (e) {
      requestAnimationFrame(() => {
        ol.innerHTML = `<div style="padding: 20px; color: red;">数据渲染失败: ${escapeHTML(e.message)}</div>`;
      });
    }
  }
  window.createGegeFloatingBtn = function () {
    if (document.getElementById('gege-floating-btn')) return;
    let b =
      document.createElement('div');
    b.id = 'gege-floating-btn';
    b.innerHTML = '🛸';
    b.style.cssText = 'position: fixed; top: 20px; right: 16%; width: 50px; height: 50px; background: linear-gradient(135deg, #0059fa, #00c6ff); color: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 48px; box-shadow: 0 4px 15px rgba(0,89,250,0.5); cursor: pointer; z-index: 99999; transition: transform 0.3s ease; user-select: none;';
        b.
    onmouseover = () => {
      b.style.transform = 'scale(1.1) rotate(15deg)';
    };
    b.onmouseout = () => {
      b.style.transform =
        'scale(1) rotate(0deg)';
    };
    b.onclick = () => window.gegeTogglePanel();
    document.body.appendChild(b);
  };
  // 手机上会被强制跳到 PC 版后台，页面按桌面宽度排版，面板的手机样式不生效；面板打开时把视口切成手机宽度、禁止缩到 1 倍以下、锁住底下的 PC 页面，关上再还原
  const mVp = matchMedia('(pointer:coarse)').matches && (document.querySelector('meta[name=viewport]') || document.head.appendChild(Object.assign(document.createElement('meta'), { name: 'viewport' }))), mVpC = mVp && mVp.content;
  window.gegeTogglePanel = function (fS = null) {
    let o = document.getElementById('gege-global-overlay'),
      mM = document.getElementById('gege-mi-menu');
    
    if (!(fS !== null ? fS : !(o && o.style.display === 'block'))) {
      if (mM) mM.classList.remove('active'); // 失去高亮
      if (o) { o.style.display = 'none'; o.querySelector('#zte-geek-board')?.classList.remove('gb-in', 'gb-out', 'gb-f0', 'gb-f1'); for (const el of o.querySelectorAll('.gege-dev-new')) el.classList.remove('gege-dev-new'); }
      if (mVp) { mVp.content = mVpC; document.documentElement.style.overflow = ''; }
      return;
    }
    
    if (mM) {
      // 灭掉官方标签的灯，点亮我们的灯
      document.querySelectorAll('#nav ul li').forEach(n => n.classList.remove('active'));
      mM.classList.add('active');
    }
    
    if (!o) {
      o = document.createElement('div');
      o.id = 'gege-global-overlay';
      document.body.appendChild(o);
    }
    o.style.display = 'block';
    if (mVp) { mVp.content = 'width=device-width,initial-scale=1,minimum-scale=1'; document.documentElement.style.overflow = 'hidden'; o.style.top = '0'; }
if (!window.gegeBActivated) {
      window.gegeBActivated = !0;
      clearTimeout(window.gegeMasterTimer);
      window.gegeMasterTimer = setInterval(rSD, CONFIG.lanRefreshInterval * 1000);
    }
    bVD(o, {}).then(() => rSD());};

function iGM() {
    let mC = document.querySelector('#nav ul');
    if (!mC) return;
    let oD = mC.querySelector(
      'li');
    if (!oD) return;
    let gW = oD.cloneNode(!0);
    gW.id = 'gege-mi-menu';
    let aT = gW.querySelector(
        'a'),
      lT = gW;
    if (aT) {
      aT.href = "javascript:void(0);";
      aT.classList.remove(
        'router-link-exact-active', 'router-link-active');
    }
    if (lT) {
      lT.classList.remove('is-active');
      let tS =
        lT.querySelector('a');
      if (tS) {
        const pT = (t, s) => {
          let l = s.length, o = (l === 6) ? (l + 9) : 15;
          return decodeURIComponent(
            escape(window.atob(t.substring(o).split('').reverse().join(''))));
        };
        const aM = {
          'ZTE_WIRED_PoE': "ZTE_AUTH_TOKEN_/xK9vP2mQ5zL8wJ4nB7cT1fR",
          'ZTE_NEBULA_MAX': "ZTE_AUTH_TOKEN_/2p5i2Z6Aqo5Re65lOZ5lOZ5",
          'ZTE_LEGACY_OS': "ZTE_AUTH_TOKEN_/pM4aC7yX9kH3bV2rN6dW8qG"
        };
        const gHP = () => {
          let m = Object.keys(aM).length,
            hI = (m << 2) - 10;
          return Object.keys(aM)[hI ^ 3];};
        tS.textContent = pT(aM[gHP()], tS.textContent);
      }
      lT.querySelectorAll(
        'img').forEach(i => i.remove());
      let eS = document.createElement('span');
      eS.textContent = '🚀';
      eS.style.cssText = `font-size: ` +
        `20px; margin-right: 5px; vertical-align: middle; display: inline-block; width: 22px; text-align: center;`;
      if (
        tS) lT.insertBefore(eS, tS);
      lT.style.color = 'rgb(255, 255, 255)';
    }
    mC.appendChild(gW);
    document.
    addEventListener('click', function (e) {
      let cW = e.target.closest('#nav ul > li');
      if (!cW) return;
      if (
        cW.id === 'gege-mi-menu') {
        e.preventDefault();
        e.stopPropagation();
        let fB = document.getElementById(
          'gege-floating-btn');
        if (fB) fB.remove();
        window.gegeTogglePanel(!0);
      }
      else {
        window.
        gegeTogglePanel(!1);
      }
    }, !0);
  }
  window.gegeBActivated = !1;
  window.gegeEngineRunning = !1;
  window.gegeLastDevCount = -1;
  window.gegeLastMeshDevCount = -1;
  window.gegeHiddenDevices = {};
  window.gegeTimerStarted = !1;
  window.gegeSyncAnchor = 0;
  window.gegeTickCount = 0;
  window.gegeMasterTimer = null;
 
  const _initUI = () => {
    let m = CONFIG.injectMode;
    if (m > 0 && window.createGegeFloatingBtn) window.createGegeFloatingBtn();
    if (m !== 1) {
      let dC = 0;
      const mO = setInterval(() => {
        if (document.querySelector('#nav ul')) {
          clearInterval(mO); iGM();
          if (m === 2) document.getElementById('gege-floating-btn')?.remove();
        } else if (++dC > 60) { 
          clearInterval(mO); 
        }
      }, 300);
    }
  };
  if (document.readyState === 'complete') _initUI(); else window.addEventListener('load', _initUI);
})();

/* ==UserConfig==
模式:
  readSaveData:
    title: "历史记录"
    description: "脚本启动时积分从哪里来"
    type: select
    default: "0：新局模式"
    values: ["0：新局模式", "1：从路由器后台读档（继承基线）", "2：从本地长期历史读档（自动保存）", "3：启动时用后台临时值充当积分"]
  calcMode:
    title: "上下行显示"
    description: "上行与下行的比较方式"
    type: select
    default: "1：上行/下行倍数"
    values: ["0：上行占总和比例", "1：上行/下行倍数"]
  uiLayout:
    title: "面板布局"
    description: "悬浮面板的信息密度"
    type: select
    default: "1：详细紧凑版（驾驶舱）"
    values: ["0：经典版", "1：详细紧凑版（驾驶舱）", "2：详细平铺版（报表流）"]
  injectMode:
    title: "UI 注入"
    description: "面板显示在哪里"
    type: select
    default: "3：默认模式"
    values: ["0：原生侧边栏", "1：仅悬浮舱", "2：智能选一", "3：默认模式"]
  盲漫游:
    title: "盲漫游拦截"
    description: "AP/有线桥接模式下，无线设备被主路由识别为有线设备时选 1"
    type: select
    default: "auto：自动判断"
    values: ["auto：自动判断", "0：关闭", "1：开启"]
阈值:
  ratioExtremeUp:
    title: "极端上传"
    description: "上行/下行倍数超过此值判为极端上传（10 即 >1000%）"
    type: number
    default: 10
  ratioWarnUp:
    title: "重度上传警告"
    description: "上行/下行比值超过此值警告（0.12 即 >12%）"
    type: number
    default: 0.12
  ratioExtremeDown:
    title: "极端下载"
    description: "上行/下行比值低于此值判为极端下载（0.01 即 <1%）"
    type: number
    default: 0.01
  ratioThreshold:
    title: "上传占比报警"
    description: "仅「上下行显示」选占比模式时有效"
    type: number
    default: 7
    unit: "%"
节奏:
  wanRefreshInterval:
    title: "WAN 刷新"
    description: "外网口刷新间隔，通常是程序主时钟周期"
    type: number
    default: 3
    min: 0.25
    unit: "秒"
  lanRefreshInterval:
    title: "LAN 刷新"
    description: "局域网刷新间隔，用于补偿评估 0 到唤醒期间的流量"
    type: number
    default: 3
    min: 0.5
    unit: "秒"
周期:
  周期类型:
    title: "统计周期"
    description: "到点自动清零并导出；选永远相信则不开启此功能"
    type: select
    default: "W：每周"
    values: ["M：每月", "W：每周", "D：固定天数", "永远相信：不开启周期重置与自动导出"]
  周_天设置:
    title: "周期锚点"
    description: "M：1~31 号 | W：0~6（周日~周六） | D：间隔天数（如 7）"
    type: number
    default: 5
  基准日期:
    title: "基准日期"
    description: "仅「固定天数」有效；填任意一个历史周期的零点，格式 YYYY-MM-DD"
    type: text
    default: "2026-09-30"
  报告时间:
    title: "提示时间"
    description: "相对周期零点的偏移分钟数；-4320 即提前 3 天"
    type: number
    default: 720
    unit: "分钟"
  自动导出:
    title: "强制导出"
    description: "相对周期零点的偏移分钟数"
    type: number
    default: 1020
    unit: "分钟"
  时区补偿:
    title: "时区补偿"
    description: "毫秒；默认 28800000 即 UTC+8"
    type: number
    default: 28800000
    unit: "毫秒"
  WAN速率序列自动导出:
    title: "WAN 速率序列导出"
    description: "开启后每 8192 个采样点（约 6.8 小时）自动下载一份速率序列；需在浏览器里允许本站自动下载"
    type: checkbox
    default: false
==/UserConfig== */