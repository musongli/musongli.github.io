/* ===========================================================
   麦子与苹果
   1. 点击落麦粒（canvas 绘制，不会留下残留节点）
   2. 图片灯箱：点开看大图，而不是把图片下载下来
   =========================================================== */

(function () {
  "use strict";

  var reduceMotion =
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- 一、点击粒子（canvas） ---------------- */

  var canvas = null, ctx = null, dpr = 1;
  var W = 0, H = 0;
  var parts = [];
  var raf = 0;
  var last = 0;

  function ensureCanvas() {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.className = "harvest-canvas";
    canvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
  }

  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  var GRAIN_COLORS = ["#d8a94a", "#c9963f", "#e2ba62", "#cf9d3f"];

  function burst(x, y) {
    if (parts.length > 140) return;
    var n = 3 + Math.floor(Math.random() * 3); // 3–5 颗

    for (var i = 0; i < n; i++) {
      var isApple = Math.random() < 0.08;
      var angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.1;
      var speed = 55 + Math.random() * 110;

      parts.push({
        x: x + (Math.random() - 0.5) * 8,
        y: y + (Math.random() - 0.5) * 8,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 9,
        life: 0.75 + Math.random() * 0.5,
        age: 0,
        apple: isApple,
        rx: isApple ? 4.8 : 1.9 + Math.random() * 0.5,
        ry: isApple ? 4.8 : 3.6 + Math.random() * 1.1,
        color: GRAIN_COLORS[(Math.random() * GRAIN_COLORS.length) | 0]
      });
    }

    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  function frame(now) {
    var dt = Math.min((now - last) / 1000, 0.05); // 切标签页回来时不要瞬移
    last = now;

    ctx.clearRect(0, 0, W, H);

    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.age += dt;
      if (p.age >= p.life) {
        parts.splice(i, 1);
        continue;
      }

      p.vy += 420 * dt;                // 重力
      p.vx *= 1 - 1.6 * dt;            // 空气阻力
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;

      var k = p.age / p.life;
      var alpha = k < 0.12 ? k / 0.12 : 1 - Math.pow((k - 0.12) / 0.88, 1.7);

      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);

      if (p.apple) {
        ctx.fillStyle = "#c3392b";
        ctx.beginPath();
        ctx.arc(0, 0, p.rx, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#7d9a4d";
        ctx.beginPath();
        ctx.ellipse(1.4, -p.rx - 1, 2.8, 1.2, -0.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // 麦芒
        ctx.strokeStyle = "rgba(184,128,42,.85)";
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(0, -p.ry + 0.4);
        ctx.lineTo(0, -p.ry - 2.6);
        ctx.stroke();
      }

      ctx.restore();
    }

    if (parts.length) {
      raf = requestAnimationFrame(frame);
    } else {
      raf = 0;
      ctx.clearRect(0, 0, W, H);
    }
  }

  if (!reduceMotion) {
    document.addEventListener(
      "click",
      function (e) {
        if (e.button !== 0) return;
        if (e.target && e.target.closest && e.target.closest(".lightbox")) return;
        // 顶部导航（首页 / 归档 / 关于）点了就跳转，粒子来不及看，直接不生成
        if (e.target && e.target.closest && e.target.closest(".site-head .nav a")) return;
        ensureCanvas();
        burst(e.clientX, e.clientY);
      },
      true
    );
  }

  /* ---------------- 一点五、整张笔记卡片都能点 ---------------- */

  function wireCards() {
    var cards = document.querySelectorAll(".post-card");
    for (var i = 0; i < cards.length; i++) {
      (function (card) {
        card.addEventListener("click", function (e) {
          if (e.target.closest && e.target.closest("a")) return;        // 标签、标题链接自己处理
          var sel = window.getSelection();
          if (sel && String(sel).length > 0) return;                    // 正在选文字，别乱跳
          var link = card.querySelector("h2 a");
          if (link) window.location.href = link.getAttribute("href");
        });
      })(cards[i]);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wireCards);
  } else {
    wireCards();
  }

  /* ---------------- 二、麦田互动：鼠标拂过 ---------------- */

  var wf = document.querySelector(".wheat-field");
  if (wf) {
    var stalks = [].slice.call(wf.querySelectorAll(".wf-stalk"));
    var segs = stalks.map(function (s) { return [].slice.call(s.querySelectorAll(".seg")); });
    var N = stalks.length;
    var rect = wf.getBoundingClientRect();
    var angles = new Float32Array(N);
    var vels = new Float32Array(N);
    var pointerX = null;
    var enterAt = 0;
    var lastX = null, lastT = 0, vx = 0;
    var wRaf = 0;

    function apply(i, a) {
      var arr = segs[i];
      if (!a) {
        if (arr[0].style.transform) {
          arr[0].style.transform = "";
          arr[1].style.transform = "";
          arr[2].style.transform = "";
        }
        return;
      }
      arr[0].style.transform = "rotate(" + (a * 0.6).toFixed(2) + "deg)";
      arr[1].style.transform = "rotate(" + (a * 0.95).toFixed(2) + "deg)";
      arr[2].style.transform = "rotate(" + (a * 1.25).toFixed(2) + "deg)";
    }

    function step() {
      var gap = rect.width / N || 1;
      var R = 120;
      var alive = false;
      var speed = Math.min(Math.abs(vx) / 1600, 1);
      var windDir = vx >= 0 ? 1 : -1;
      var active = pointerX !== null;
      // 刚进入麦田时慢慢起势，避免“一进来就整片倒”
      var ramp = active ? Math.min(1, Math.max(0, (performance.now() - enterAt) / 260)) : 1;

      for (var i = 0; i < N; i++) {
        var target = 0;
        if (active) {
          var cx = (i + 0.5) * gap;
          var d = cx - pointerX;
          var dist = Math.abs(d);
          if (dist < R) {
            var k = 1 - dist / R;
            var dir = d >= 0 ? 1 : -1;
            target = (dir * 8.5 * Math.pow(k, 0.8) + windDir * speed * 6.5 * Math.pow(k, 1.3)) * ramp;
          }
        }

        var cur = angles[i];
        var v = vels[i];
        var pulling = Math.abs(target) > Math.abs(cur);

        // 跟随和回弹用不同的弹性：回弹更软、阻尼更小，会有轻微摆动
        var stiff = pulling ? 0.15 : 0.04;
        var damp = pulling ? 0.36 : 0.15;

        v += (target - cur) * stiff - v * damp;
        cur += v;

        if (!active && Math.abs(cur) < 0.02 && Math.abs(v) < 0.02) {
          cur = 0;
          v = 0;
        }

        if (cur !== angles[i] || v !== vels[i]) {
          angles[i] = cur;
          vels[i] = v;
          apply(i, cur);
          alive = true;
        }
        if (Math.abs(cur) > 0.1 || Math.abs(v) > 0.1) alive = true;
      }

      vx *= 0.9;
      return alive;
    }

    function tick() {
      wRaf = 0;
      var alive = step();
      if (alive || pointerX !== null) wRaf = requestAnimationFrame(tick);
    }

    wf.addEventListener("mousemove", function (e) {
      rect = wf.getBoundingClientRect();
      if (pointerX === null) enterAt = performance.now();
      var x = e.clientX - rect.left;
      var now = performance.now();
      if (lastX !== null) {
        var dt = Math.max(8, now - lastT);
        vx = ((x - lastX) / dt) * 1000;
      }
      pointerX = x;
      lastX = x;
      lastT = now;
      step(); // 先同步走一帧，别等下一帧
      if (!wRaf) wRaf = requestAnimationFrame(tick);
    });

    wf.addEventListener("mouseleave", function () {
      pointerX = null;
      enterAt = 0;
      lastX = null;
      vx = 0;
      if (!wRaf) wRaf = requestAnimationFrame(tick);
    });

    window.addEventListener("resize", function () {
      rect = wf.getBoundingClientRect();
    });
  }

  /* ---------------- 二点五、麦田里点击：狼钻出来 ---------------- */

  var wfHolo = document.querySelector(".wheat-field");
  if (wfHolo && !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
    var assetBase = (function () {
      var s = document.querySelector('script[src*="harvest.js"]');
      return s ? s.src.replace(/harvest\.js.*$/, "") : "";
    })();

    var holoLayer = null;
    var holoLive = 0;
    var HOLO_MAX = 1; // 同时只允许一个

    wfHolo.addEventListener("click", function () {
      if (holoLive >= HOLO_MAX) return;

      if (!holoLayer) {
        holoLayer = document.createElement("div");
        holoLayer.className = "holo-layer";
        wfHolo.appendChild(holoLayer);
      }

      var r = wfHolo.getBoundingClientRect();
      var n = 1; // 一次只冒一个

      for (var i = 0; i < n; i++) {
        if (holoLive >= HOLO_MAX) break;

        var h = Math.round(r.height * (0.5 + Math.random() * 0.28));

        var wrap = document.createElement("div");
        wrap.className = "holo-pop";
        wrap.style.setProperty("--x", (7 + Math.random() * 86).toFixed(1) + "%");
        wrap.style.setProperty("--rot", ((Math.random() - 0.5) * 14).toFixed(1) + "deg");
        wrap.style.setProperty("--h", h + "px");
        wrap.style.animationDuration = (2.2 + Math.random() * 1.3).toFixed(2) + "s";
        wrap.style.animationDelay = (Math.random() * 0.28).toFixed(2) + "s";

        var img = document.createElement("img");
        img.className = "holo-img";
        img.src = assetBase + "holo.png";
        img.alt = "";

        // 捏她一下：压扁回弹，麦粒撒出来
        img.addEventListener("click", function (e) {
          e.stopPropagation();
          this.classList.remove("pinch");
          void this.offsetWidth;
          this.classList.add("pinch");
          var rr = this.getBoundingClientRect();
          burst(rr.left + rr.width / 2, rr.top + rr.height * 0.3);
        });

        wrap.appendChild(img);

        holoLive++;
        wrap.addEventListener("animationend", function (e) {
          if (e.target !== wrap) return; // 小跳的动画不触发移除
          holoLive--;
          wrap.remove();
        });

        holoLayer.appendChild(wrap);
      }
    });
  }

  /* ---------------- 三、图片灯箱 ---------------- */

  var lb = null, lbImg = null, lbCap = null;

  function build() {
    lb = document.createElement("div");
    lb.className = "lightbox";
    lb.setAttribute("role", "dialog");
    lb.setAttribute("aria-modal", "true");
    lb.setAttribute("aria-label", "图片预览");
    lb.innerHTML =
      '<button class="lb-close" type="button" aria-label="关闭">×</button>' +
      '<img alt="">' +
      '<p class="lb-cap"></p>';
    document.body.appendChild(lb);

    lbImg = lb.querySelector("img");
    lbCap = lb.querySelector(".lb-cap");

    lb.addEventListener("click", function (e) {
      if (e.target === lb || (e.target.classList && e.target.classList.contains("lb-close"))) {
        close();
      }
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" || e.key === "Esc") close();
    });
  }

  function open(href, alt) {
    if (!lb) build();
    lbImg.src = href;
    lbImg.alt = alt || "";
    lbCap.textContent = alt || "";
    lb.classList.add("on");
    document.documentElement.style.overflow = "hidden";
  }

  function close() {
    if (!lb) return;
    lb.classList.remove("on");
    document.documentElement.style.overflow = "";
    lbImg.removeAttribute("src");
  }

  /* ---------------- 四、明暗切换 ---------------- */

  var themeBtn = document.querySelector(".theme-btn");
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var root = document.documentElement;
      var next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem("theme", next); } catch (e) {}
    });
  }

  /* ---------------- 五、旋转苹果回到顶部 ---------------- */

  var topBtn = document.querySelector(".to-top");
  if (topBtn) {
    topBtn.addEventListener("click", function () {
      var calm =
        window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: calm ? "auto" : "smooth" });
    });
  }

  document.addEventListener("click", function (e) {
    var a = e.target.closest ? e.target.closest("a.fig") : null;
    if (!a) return;
    e.preventDefault();
    var img = a.querySelector("img");
    open(a.getAttribute("href"), img ? img.alt : "");
  });
})();
