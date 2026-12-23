/* ============================================================
   白山黑水 · 东北特产网  公共脚本
   功能：公共页头页尾、页面点击量统计（localStorage）、各页面渲染
   ------------------------------------------------------------
   计数键说明：
     page:province-heilongjiang …  页面级点击量（首页不计，只累计全站访问）
     item:wuchang …                单个特产被查看次数
     site-total                    全站累计访问
   ============================================================ */

var BHS = (function () {
  'use strict';

  var PREFIX = 'bhs_v2_';
  var memory = {}; // localStorage 不可用时的退路

  /* ---------- 1. 存储与计数 ---------- */

  function read(key, def) {
    try {
      var raw = localStorage.getItem(PREFIX + key);
      if (raw === null) return def;
      return JSON.parse(raw);
    } catch (e) {
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : def;
    }
  }

  function write(key, val) {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(val));
    } catch (e) {
      memory[key] = val;
    }
  }

  function counters() {
    return read('counters', {});
  }

  function saveCounters(c) {
    write('counters', c);
  }

  function track(key, label, type) {
    var c = counters();
    if (!c[key]) c[key] = { label: label, type: type, n: 0 };
    c[key].label = label;
    c[key].type = type;
    c[key].n = (c[key].n || 0) + 1;
    saveCounters(c);
    return c[key].n;
  }

  function trackPage(key, label) {
    track('page:' + key, label, 'page');
    track('site-total', '全站累计访问', 'total');
  }

  /* 首页不参与页面点击统计，只累计全站访问 */
  function trackTotal() {
    track('site-total', '全站累计访问', 'total');
  }

  function trackItem(id, label) {
    return track('item:' + id, label, 'item');
  }

  function getCount(key) {
    var c = counters();
    return c[key] ? c[key].n : 0;
  }

  function countsOf(type) {
    var c = counters();
    var out = [];
    for (var k in c) {
      if (c[k].type === type) out.push({ key: k, label: c[k].label, n: c[k].n });
    }
    return out.sort(function (a, b) { return b.n - a.n; });
  }

  function fmt(n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  /* ---------- 2. 数据查询 ---------- */

  function allSpecs() {
    var out = [];
    PROVINCES.forEach(function (p) {
      p.specialties.forEach(function (s) {
        out.push({ spec: s, province: p });
      });
    });
    return out;
  }

  function totalSpecs() {
    return allSpecs().length;
  }

  function provinceById(id) {
    for (var i = 0; i < PROVINCES.length; i++) {
      if (PROVINCES[i].id === id) return PROVINCES[i];
    }
    return null;
  }

  function findSpec(id) {
    var list = allSpecs();
    for (var i = 0; i < list.length; i++) {
      if (list[i].spec.id === id) return list[i];
    }
    return null;
  }

  function img(id, i) {
    return 'assets/img/' + id + '-' + i + '.jpg';
  }

  function esc(str) {
    return String(str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function qs(name) {
    var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(location.search);
    return m ? decodeURIComponent(m[1]) : '';
  }

  /* ---------- 3. 公共页头 / 页尾 ---------- */

  var NAV = [
    { key: 'home', file: 'index.html', text: '首页' },
    { key: 'heilongjiang', file: 'heilongjiang.html', text: '黑龙江' },
    { key: 'jilin', file: 'jilin.html', text: '吉林' },
    { key: 'liaoning', file: 'liaoning.html', text: '辽宁' },
    { key: 'ranking', file: 'ranking.html', text: '点击排行' }
  ];

  function buildShell(active) {
    var header = document.getElementById('site-header');
    if (header) {
      var links = NAV.map(function (n) {
        return '<a class="nav-link' + (n.key === active ? ' is-active' : '') + '" href="' +
          n.file + '">' + n.text + '</a>';
      }).join('');
      header.innerHTML =
        '<div class="nav-inner">' +
          '<a class="brand" href="index.html">' +
            '<span class="brand-mark">白山黑水</span>' +
            '<span class="brand-sub">东北特产网 · NORTHEAST</span>' +
          '</a>' +
          '<nav class="nav">' + links + '</nav>' +
        '</div>';
    }

    var footer = document.getElementById('site-footer');
    if (footer) {
      var total = getCount('site-total');
      var slim = active === 'ranking';
      footer.innerHTML =
        '<div class="footer-inner' + (slim ? ' footer-slim' : '') + '">' +
          '<div class="footer-col">' +
            '<div class="footer-brand">' + SITE.fullName + '</div>' +
            '<p class="footer-desc">' + SITE.vision + '</p>' +
          '</div>' +
          '<div class="footer-col">' +
            '<div class="footer-title">栏目导航</div>' +
            NAV.map(function (n) {
              return '<a class="footer-link" href="' + n.file + '">' + n.text + '</a>';
            }).join('') +
            '<a class="footer-link" href="design.html">网站策划与设计说明</a>' +
          '</div>' +
          '<div class="footer-col">' +
            (slim
              ? '<div class="footer-title">访问统计</div>' +
                '<p class="footer-meta">全站累计访问：<strong class="hl">' + fmt(total) + '</strong> 次</p>'
              : '<div class="footer-title">访问统计</div>' +
                '<p class="footer-meta">全站累计访问：<strong class="hl">' + fmt(total) + '</strong> 次</p>') +
          '</div>' +
        '</div>' +
        '<div class="footer-bottom">' +
          '<span>© 2026 白山黑水 · 东北特产网</span>' +
        '</div>';
    }
  }

  /* 页面底部“本页点击”小条 */
  function pageBadge(label, n) {
    return '<div class="page-hit">' +
      '<span class="dot"></span>本页累计点击 <strong class="hl">' + fmt(n) + '</strong> 次' +
      '<span class="page-hit-tip">（每刷新一次 +1，数据存在本地）</span>' +
      '</div>';
  }

  /* ---------- 4. 首页 ---------- */

  function cardHtml(item) {
    var s = item.spec, p = item.province;
    var n = getCount('item:' + s.id);
    return '<a class="sp-card" href="detail.html?id=' + s.id + '">' +
      '<div class="sp-media"><img src="' + img(s.id, 1) + '" alt="' + esc(s.name) + '" loading="lazy">' +
        '<span class="sp-prov" style="--pc:' + p.color + '">' + p.name + '</span>' +
        '<span class="sp-views">浏览 ' + fmt(n) + '</span>' +
      '</div>' +
      '<div class="sp-body">' +
        '<h3 class="sp-name">' + s.name + '</h3>' +
        '<p class="sp-brief">' + s.brief + '</p>' +
        '<div class="sp-tags">' + s.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
        '<div class="sp-foot"><span class="sp-price">' + s.price + '</span><span class="sp-spec">' + s.spec + '</span></div>' +
      '</div>' +
    '</a>';
  }

  function initHome() {
    trackTotal();
    buildShell('home');

    var hits = countsOf('item').reduce(function (a, b) { return a + b.n; }, 0);

    /* 顶部数据条 */
    var stats = document.getElementById('home-stats');
    if (stats) {
      stats.innerHTML =
        '<div class="stat"><span class="stat-num">' + totalSpecs() + '</span><span class="stat-label">收录特产</span></div>' +
        '<div class="stat"><span class="stat-num">3</span><span class="stat-label">覆盖省份</span></div>' +
        '<div class="stat"><span class="stat-num">' + fmt(hits) + '</span><span class="stat-label">特产详情浏览</span></div>' +
        '<div class="stat"><span class="stat-num">' + fmt(getCount('site-total')) + '</span><span class="stat-label">全站访问</span></div>';
    }

    /* 地图省份热区 */
    var groups = document.querySelectorAll('.map-prov');
    var panel = document.getElementById('map-panel');

    function paintPanel(pid) {
      var p = provinceById(pid);
      if (!p || !panel) return;
      panel.style.setProperty('--pc', p.color);
      panel.innerHTML =
        '<div class="panel-tag">' + p.en + '</div>' +
        '<h3 class="panel-title">' + p.name + '<small>' + p.theme + '</small></h3>' +
        '<p class="panel-desc">' + p.intro[0].slice(0, 78) + '…</p>' +
        '<div class="panel-list">' +
          p.specialties.slice(0, 3).map(function (s) {
            return '<span>' + s.name + '</span>';
          }).join('') +
          '<span class="panel-more">等 ' + p.specialties.length + ' 种</span>' +
        '</div>' +
        '<div class="panel-actions">' +
          '<a class="btn btn-solid" href="' + p.id + '.html">进入' + p.name + '特产页</a>' +
          '<span class="panel-hit">该页点击 ' + fmt(getCount('page:province-' + p.id)) + ' 次</span>' +
        '</div>';
      document.querySelectorAll('.map-prov').forEach(function (g) {
        g.classList.toggle('is-on', g.getAttribute('data-province') === pid);
      });
    }

    groups.forEach(function (g) {
      var pid = g.getAttribute('data-province');
      g.addEventListener('mouseenter', function () { paintPanel(pid); });
      g.addEventListener('focus', function () { paintPanel(pid); });
      g.addEventListener('click', function () { location.href = pid + '.html'; });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); location.href = pid + '.html'; }
      });
    });
    paintPanel('heilongjiang');

    /* 省份卡片 */
    var provBox = document.getElementById('province-cards');
    if (provBox) {
      provBox.innerHTML = PROVINCES.map(function (p) {
        return '<a class="prov-card" href="' + p.id + '.html" style="--pc:' + p.color + '">' +
          '<div class="prov-head"><span class="prov-abbr">' + p.abbr + '</span>' +
            '<div><div class="prov-name">' + p.name + '</div><div class="prov-theme">' + p.theme + '</div></div>' +
            '<span class="prov-count">' + p.specialties.length + ' 种</span>' +
          '</div>' +
          '<div class="prov-thumbs">' +
            p.specialties.slice(0, 3).map(function (s) {
              return '<img src="' + img(s.id, 2) + '" alt="' + esc(s.name) + '">';
            }).join('') +
          '</div>' +
          '<div class="prov-names">' + p.specialties.slice(0, 3).map(function (s) { return s.name; }).join(' · ') + '</div>' +
        '</a>';
      }).join('');
    }

    /* 精选特产 */
    var featured = document.getElementById('featured-grid');
    if (featured) {
      var hot = allSpecs().filter(function (x) { return x.spec.hot; });
      featured.innerHTML = hot.map(cardHtml).join('');
    }
  }

  /* ---------- 5. 省份页 ---------- */

  function initProvince(pid) {
    var p = provinceById(pid);
    if (!p) return;
    trackPage('province-' + pid, p.name + '特产页');
    buildShell(pid);

    var pageN = getCount('page:province-' + pid);
    var itemHits = p.specialties.reduce(function (a, s) { return a + getCount('item:' + s.id); }, 0);

    var hero = document.getElementById('prov-hero');
    if (hero) {
      hero.style.setProperty('--pc', p.color);
      hero.innerHTML =
        '<div class="prov-hero-inner">' +
          '<div class="breadcrumb"><a href="index.html">首页</a><span>/</span>' +
            '<a href="index.html#map">东三省地图</a><span>/</span><em>' + p.name + '特产</em></div>' +
          '<div class="prov-hero-main">' +
            '<div class="prov-hero-left">' +
              '<div class="prov-en">' + p.en + '</div>' +
              '<h1 class="prov-h1">' + p.name + '特产<span class="prov-abbr-lg">' + p.abbr + '</span></h1>' +
              '<div class="prov-theme-lg">' + p.theme + '</div>' +
              '<p class="prov-intro">' + p.intro[0] + '</p>' +
              '<p class="prov-intro">' + p.intro[1] + '</p>' +
              '<div class="prov-facts">' +
                '<span>代表城市：' + p.cities + '</span>' +
              '</div>' +
            '</div>' +
            '<div class="prov-hero-right">' +
              '<div class="mini-stat"><span class="mini-num">' + p.specialties.length + '</span><span>收录特产</span></div>' +
              '<div class="mini-stat"><span class="mini-num">' + fmt(itemHits) + '</span><span>详情浏览</span></div>' +
              '<div class="mini-stat"><span class="mini-num">' + fmt(pageN) + '</span><span>本页点击</span></div>' +
            '</div>' +
          '</div>' +
        '</div>';
    }

    /* 省份页内的快速跳转 */
    var jump = document.getElementById('prov-jump');
    if (jump) {
      jump.innerHTML = p.specialties.map(function (s) {
        return '<a href="#' + s.id + '">' + s.name + '</a>';
      }).join('');
    }

    var list = document.getElementById('prov-list');
    if (list) {
      list.innerHTML = p.specialties.map(function (s, i) {
        var n = getCount('item:' + s.id);
        return '<article class="prov-item" id="' + s.id + '">' +
          '<div class="pi-media">' +
            '<img src="' + img(s.id, 1) + '" alt="' + esc(s.name) + '" loading="lazy">' +
            '<span class="pi-index">' + String(i + 1).padStart(2, '0') + '</span>' +
          '</div>' +
          '<div class="pi-body">' +
            '<div class="pi-head"><h2 class="pi-name">' + s.name + '</h2>' +
              '<span class="pi-views">被查看 <strong>' + fmt(n) + '</strong> 次</span></div>' +
            '<div class="pi-meta"><span>' + s.origin + '</span><span>' + s.spec + '</span><span class="pi-price">' + s.price + '</span></div>' +
            '<p class="pi-brief">' + s.brief + '</p>' +
            '<div class="pi-tags">' + s.tags.map(function (t) { return '<span>' + t + '</span>'; }).join('') + '</div>' +
            '<a class="btn btn-line" href="detail.html?id=' + s.id + '">查看详情与图集</a>' +
          '</div>' +
        '</article>';
      }).join('');
    }

    var badge = document.getElementById('prov-hit');
    if (badge) badge.innerHTML = pageBadge(p.name + '特产页', pageN);
  }

  /* ---------- 6. 特产详情页 ---------- */

  function initDetail() {
    var id = qs('id');
    var found = findSpec(id);
    var main = document.getElementById('detail-main');
    var all = allSpecs();
    var fallback = all[0];

    if (!found) {
      if (main) {
        main.innerHTML = '<div class="empty">没有找到这个特产，可能链接写错了。' +
          '<a class="btn btn-solid" href="index.html">回到首页地图</a></div>';
      }
      buildShell('home');
      return;
    }

    var s = found.spec, p = found.province;
    var n = trackItem(s.id, p.name + ' · ' + s.name);
    buildShell(p.id);
    document.title = s.name + ' · ' + SITE.fullName;

    var related = p.specialties.filter(function (x) { return x.id !== s.id; }).slice(0, 3)
      .map(function (x) { return { spec: x, province: p }; });

    main.innerHTML =
      '<div class="detail-wrap" style="--pc:' + p.color + '">' +
        '<div class="breadcrumb"><a href="index.html">首页</a><span>/</span>' +
          '<a href="' + p.id + '.html">' + p.name + '特产</a><span>/</span><em>' + s.name + '</em></div>' +
        '<div class="detail-grid">' +
          '<div class="gallery">' +
            '<div class="gallery-main"><img id="gallery-main" src="' + img(s.id, 1) + '" alt="' + esc(s.name) + '"></div>' +
            '<div class="gallery-thumbs">' +
              [1, 2, 3].map(function (i) {
                return '<button class="thumb' + (i === 1 ? ' is-on' : '') + '" data-src="' + img(s.id, i) + '">' +
                  '<img src="' + img(s.id, i) + '" alt="' + esc(s.name) + ' 图 ' + i + '"></button>';
              }).join('') +
            '</div>' +
            '<p class="gallery-tip">三张图分别为整份、细节与近景；替换 assets/img/' + s.id + '-1~3.jpg 即可换成自有素材。</p>' +
          '</div>' +
          '<div class="detail-info">' +
            '<div class="detail-prov" style="--pc:' + p.color + '">' + p.name + ' · ' + p.theme + '</div>' +
            '<h1 class="detail-name">' + s.name + '</h1>' +
            '<p class="detail-brief">' + s.brief + '</p>' +
            '<div class="detail-price"><span class="price-now">' + s.price + '</span><span class="price-spec">' + s.spec + '</span>' +
              '<span class="price-note">参考价格区间，随等级与规格浮动</span></div>' +
            '<dl class="detail-spec">' +
              '<div><dt>产地</dt><dd>' + s.origin + '</dd></div>' +
              '<div><dt>规格</dt><dd>' + s.spec + '</dd></div>' +
              '<div><dt>标签</dt><dd>' + s.tags.join(' / ') + '</dd></div>' +
              '<div><dt>浏览</dt><dd><strong class="hl">' + fmt(n) + '</strong> 次（进入本页计一次）</dd></div>' +
            '</dl>' +
            '<div class="detail-actions">' +
              '<a class="btn btn-solid" href="' + p.id + '.html">返回' + p.name + '特产页</a>' +
              '<a class="btn btn-line" href="ranking.html">看点击排行</a>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="detail-body">' +
          '<h2 class="section-title">风土与吃法</h2>' +
          s.intro.map(function (t, i) {
            return '<div class="para-block"><span class="para-no">' + (i + 1) + '</span><p>' + t + '</p></div>';
          }).join('') +
        '</div>' +
        '<div class="related">' +
          '<h2 class="section-title">同省其他特产</h2>' +
          '<div class="related-grid">' + related.map(cardHtml).join('') + '</div>' +
        '</div>' +
      '</div>';

    var mainImg = document.getElementById('gallery-main');
    document.querySelectorAll('.thumb').forEach(function (btn) {
      btn.addEventListener('click', function () {
        mainImg.src = btn.getAttribute('data-src');
        document.querySelectorAll('.thumb').forEach(function (b) { b.classList.remove('is-on'); });
        btn.classList.add('is-on');
      });
    });
  }

  /* ---------- 7. 点击量排行页 ---------- */

  function initRanking() {
    trackTotal();
    buildShell('ranking');

    var items = countsOf('item');
    var maxItem = items.length ? items[0].n : 1;

    /* 页面点击合计只统计清单内的页面（首页、排行页不计） */
    var pageTotal = PAGES.reduce(function (a, pg) { return a + getCount('page:' + pg.key); }, 0);
    var itemTotal = items.reduce(function (a, b) { return a + b.n; }, 0);
    var hottest = items.length ? items[0] : null;

    var summary = document.getElementById('rank-summary');
    if (summary) {
      summary.innerHTML =
        '<div class="stat"><span class="stat-num">' + fmt(getCount('site-total')) + '</span><span class="stat-label">全站累计访问</span></div>' +
        '<div class="stat"><span class="stat-num">' + fmt(pageTotal) + '</span><span class="stat-label">页面点击合计</span></div>' +
        '<div class="stat"><span class="stat-num">' + fmt(itemTotal) + '</span><span class="stat-label">特产详情浏览</span></div>' +
        '<div class="stat"><span class="stat-num stat-small">' + (hottest ? hottest.label : '—') + '</span><span class="stat-label">当前最热特产</span></div>';
    }

    var pageBox = document.getElementById('rank-pages');
    if (pageBox) {
      pageBox.innerHTML = PAGES.map(function (pg) {
        var n = getCount('page:' + pg.key);
        return '<tr><td>' + pg.label + '</td><td class="mono">' + pg.file + '</td>' +
          '<td class="num">' + fmt(n) + '</td></tr>';
      }).join('');
    }

    var itemBox = document.getElementById('rank-items');
    if (itemBox) {
      if (!items.length) {
        itemBox.innerHTML = '<tr><td colspan="4" class="empty-cell">还没有浏览记录，先去首页点开一个特产吧。</td></tr>';
      } else {
        itemBox.innerHTML = items.map(function (it, i) {
          var id = it.key.replace('item:', '');
          var s = findSpec(id);
          var pct = Math.max(4, Math.round(it.n / maxItem * 100));
          return '<tr>' +
            '<td class="rank-no">' + (i + 1) + '</td>' +
            '<td><a class="rank-link" href="detail.html?id=' + id + '">' + it.label.replace(/^.*· /, '') + '</a></td>' +
            '<td class="rank-bar-cell"><div class="rank-bar" style="width:' + pct + '%;--pc:' + (s ? s.province.color : '#2f6b4f') + '"></div></td>' +
            '<td class="num">' + fmt(it.n) + '</td>' +
          '</tr>';
        }).join('');
      }
    }
  }

  /* ---------- 对外接口 ---------- */

  /* 清理旧版本遗留的首页 / 排行页计数 */
  (function () {
    var c = counters();
    var dirty = false;
    ['page:home', 'page:ranking'].forEach(function (k) {
      if (c[k]) { delete c[k]; dirty = true; }
    });
    if (dirty) saveCounters(c);
  })();

  return {
    initHome: initHome,
    initProvince: initProvince,
    initDetail: initDetail,
    initRanking: initRanking,
    fmt: fmt,
    getCount: getCount,
    totalSpecs: totalSpecs
  };
})();
