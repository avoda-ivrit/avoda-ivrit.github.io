(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  var D = window.QDATA, ICON = window.ICON || {};
  var ROUND = 12, MIX = {order:3, who:5, tf:4};
  var TIME = {order:35, who:20, tf:12};
  var SHAPES = ['<svg class="shp" viewBox="0 0 20 20"><path d="M10 2 L19 18 H1 Z" fill="#fff"/></svg>',
    '<svg class="shp" viewBox="0 0 20 20"><path d="M10 1 L19 10 L10 19 L1 10 Z" fill="#fff"/></svg>',
    '<svg class="shp" viewBox="0 0 20 20"><circle cx="10" cy="10" r="9" fill="#fff"/></svg>',
    '<svg class="shp" viewBox="0 0 20 20"><rect x="2" y="2" width="16" height="16" rx="2" fill="#fff"/></svg>'];
  var RANKS = [[0,"שוליה מתחיל 🧹","כולם מתחילים מאיפשהו. עוד סיבוב ואתם כבר מחזיקים פטיש."],
    [4,"פועל בניין חרוץ 🧱","יש ידיים טובות! עוד קצת ניסיון ואתם מנהלים את האתר."],
    [7,"מנהל עבודה 📋","יודעים מי עושה מה ומתי. האתר בידיים טובות."],
    [10,"קבלן ראשי 🏗️","כמעט מושלם. הבית עומד, הדגל מתנופף!"],
    [12,"אדריכל־על 👑","12 מתוך 12! בניתם את כל הבית בלי טעות אחת."]];

  function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }

  // ---------- sound (off by default) ----------
  var soundOn = false, ac = null;
  try { soundOn = localStorage.getItem("avb_sound") === "1"; } catch(e){}
  function setMute(){ $("mute").textContent = soundOn ? "🔊" : "🔇"; $("mute").setAttribute("aria-pressed", soundOn ? "true" : "false"); $("mute").setAttribute("aria-label", soundOn ? "השתקת צלילים" : "הפעלת צלילים"); }
  function tone(f, t0, dur, type, vol){
    if (!soundOn) return;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") ac.resume();
      var o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + (t0 || 0);
      o.type = type || "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, s);
      g.gain.exponentialRampToValueAtTime(vol || 0.18, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
      o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + dur + 0.02);
    } catch(e){}
  }
  var SFX = {
    ok: function(){ tone(523,0,.15,"triangle"); tone(659,.09,.15,"triangle"); tone(784,.18,.3,"triangle"); },
    bad: function(){ tone(200,0,.25,"sawtooth",.12); tone(150,.18,.35,"sawtooth",.12); },
    tap: function(){ tone(880,0,.06,"square",.06); },
    tick: function(){ tone(1200,0,.04,"square",.05); },
    end: function(){ [523,659,784,1047,784,1047].forEach(function(f,i){ tone(f,i*.12,.25,"triangle"); }); }
  };
  $("mute").addEventListener("click", function(){ soundOn = !soundOn; try { localStorage.setItem("avb_sound", soundOn ? "1" : "0"); } catch(e){} setMute(); SFX.tap(); });
  setMute();

  // ---------- scene ----------
  var scene = $("scene"), stage = $("stage"), built = 0;
  function setBuilt(n, animateNew){
    var pcs = scene.querySelectorAll(".pc");
    for (var i = 0; i < pcs.length; i++){
      var s = +pcs[i].getAttribute("data-s");
      pcs[i].classList.toggle("on", s <= n);
      if (animateNew && s === n){ pcs[i].classList.remove("new"); void pcs[i].getBoundingClientRect(); pcs[i].classList.add("new"); puff(pcs[i]); }
    }
    scene.classList.toggle("lit", n >= 12);
    built = n;
  }
  function puff(el){
    try {
      var b = el.getBBox(), d = $("dust");
      d.style.setProperty("--dx", (b.x + b.width / 2) + "px"); d.style.setProperty("--dy", (b.y + b.height) + "px");
      d.classList.remove("go"); void d.getBoundingClientRect(); d.classList.add("go");
    } catch(e){}
  }
  function flash(cls, ms){ scene.classList.remove(cls); void scene.getBoundingClientRect(); scene.classList.add(cls); setTimeout(function(){ scene.classList.remove(cls); }, ms); }
  function pop(icon, txt){
    var p = $("pop"); p.hidden = true; $("popIcon").textContent = icon; $("popTxt").textContent = txt; $("popTxt").hidden = !txt;
    void p.offsetWidth; p.hidden = false; clearTimeout(pop.t); pop.t = setTimeout(function(){ p.hidden = true; }, 2100);
  }

  // ---------- round ----------
  var round = [], idx = 0, okN = 0, pts = 0, streak = 0, best = 0, locked = false, tStart = 0, tTimer = null, tickTimer = null, cur = null;
  function pick(){
    var pools = { order: shuffle(D.order), who: shuffle(D.who), tf: shuffle(D.tf) }, list = [];
    Object.keys(MIX).forEach(function(k){ for (var i = 0; i < MIX[k]; i++) list.push({ kind: k, d: pools[k][i] }); });
    // keep the joke question to at most one; place kinds so no two "order" are adjacent and we open with a "who"
    for (var tries = 0; tries < 200; tries++){
      list = shuffle(list);
      var ok = list[0].kind === "who";
      for (var j = 1; j < list.length && ok; j++) if (list[j].kind === "order" && list[j-1].kind === "order") ok = false;
      if (ok) break;
    }
    return list;
  }
  function show(id){ ["intro","game","end"].forEach(function(s){ $(s).hidden = s !== id; }); document.body.classList.toggle("playing", id === "game"); $("hud").hidden = id !== "game"; window.scrollTo(0, 0); }
  function start(){
    round = pick(); idx = 0; okN = 0; pts = 0; streak = 0; best = 0;
    setBuilt(0, false); updHud(); show("game"); renderQ();
  }
  function updHud(bumpPts){
    $("qnum").textContent = Math.min(idx + 1, round.length) + "/" + round.length;
    $("pts").textContent = pts; $("streakN").textContent = streak; $("streak").hidden = streak < 2;
    if (bumpPts){ var p = $("pts").parentNode; p.classList.remove("bump"); void p.offsetWidth; p.classList.add("bump"); }
  }

  function renderQ(){
    cur = round[idx]; locked = false; updHud();
    $("feedback").hidden = true;
    var q = $("qcard"); q.style.animation = "none"; void q.offsetWidth; q.style.animation = "";
    var A = $("answers"); A.innerHTML = ""; A.className = "answers";
    if (cur.kind === "who"){
      $("qtype").textContent = cur.d.joke ? "📞 למי תקרא? (שאלת צחוק)" : "📞 למי תקרא?";
      $("qtext").textContent = cur.d.q.replace(/[?]$/, "") + (cur.d.q.slice(-1) === "?" ? "?" : "");
      var opts = cur.d.opts.map(function(o, i){ return { t: o, ok: i === cur.d.ok }; });
      cur.opts = shuffle(opts); A.className = "answers grid";
      cur.opts.forEach(function(o, i){
        var b = document.createElement("button"); b.type = "button"; b.className = "ans c" + i;
        b.innerHTML = SHAPES[i] + "<span>" + esc(o.t) + "</span>";
        b.addEventListener("click", function(){ answerChoice(i, b); }); A.appendChild(b);
      });
    } else if (cur.kind === "tf"){
      $("qtype").textContent = "✅ נכון או לא נכון?"; $("qtext").textContent = cur.d.q;
      A.className = "answers grid tf";
      cur.opts = [{ t: "נכון", ok: cur.d.a === true, ic: "✓" }, { t: "לא נכון", ok: cur.d.a === false, ic: "✗" }];
      cur.opts.forEach(function(o, i){
        var b = document.createElement("button"); b.type = "button"; b.className = "ans " + (i ? "c0" : "c1");
        b.innerHTML = '<span class="big2">' + o.ic + "</span><span>" + o.t + "</span>";
        b.addEventListener("click", function(){ answerChoice(i, b); }); A.appendChild(b);
      });
    } else {
      $("qtype").textContent = "🔢 סדר נכון"; $("qtext").textContent = cur.d.q + ": מה קודם?";
      cur.picked = []; var items = cur.d.items.map(function(t, i){ return { t: t, pos: i }; });
      do { cur.tiles = shuffle(items); } while (cur.tiles.every(function(x, i){ return x.pos === i; }));
      A.innerHTML = '<p class="ohint">הקישו על השלבים לפי הסדר (1 = ראשון). הקשה נוספת מבטלת.</p><div class="olist" id="olist"></div>' +
        '<div class="orow"><button type="button" class="btn ghost" id="oReset">איפוס</button><button type="button" class="btn primary check" id="oCheck" disabled>בדיקה ✓</button></div>';
      var L = $("olist");
      cur.tiles.forEach(function(it, i){
        var b = document.createElement("button"); b.type = "button"; b.className = "tile"; b.style.animationDelay = (i * 0.05) + "s";
        b.innerHTML = '<span class="num"></span><span class="tt">' + esc(it.t) + "</span>"; it.el = b;
        b.addEventListener("click", function(){ tapTile(it); }); L.appendChild(b);
      });
      $("oReset").addEventListener("click", function(){ if (locked) return; cur.picked = []; paintTiles(); SFX.tap(); });
      $("oCheck").addEventListener("click", function(){ if (!locked && cur.picked.length === cur.tiles.length) finishOrder(false); });
    }
    startTimer(TIME[cur.kind] + (cur.kind === "order" ? (cur.d.items.length - 4) * 5 : 0));
  }

  // ---------- timer ----------
  function startTimer(sec){
    clearTimeout(tTimer); clearInterval(tickTimer);
    var bar = $("tbar"); bar.className = "tbar"; bar.style.transition = "none"; bar.style.transform = "scaleX(1)";
    void bar.offsetWidth; bar.style.transition = "transform " + sec + "s linear"; bar.style.transform = "scaleX(0)";
    cur.total = sec; tStart = Date.now(); $("tnum").textContent = sec;
    tickTimer = setInterval(function(){
      var left = Math.max(0, Math.ceil(sec - (Date.now() - tStart) / 1000)); $("tnum").textContent = left;
      bar.classList.toggle("low", left <= sec * 0.5); bar.classList.toggle("crit", left <= 3);
      if (left <= 3 && left > 0) SFX.tick();
    }, 1000);
    tTimer = setTimeout(timeUp, sec * 1000);
  }
  function stopTimer(){
    clearTimeout(tTimer); clearInterval(tickTimer);
    var bar = $("tbar"), w = bar.getBoundingClientRect().width, full = bar.parentNode.getBoundingClientRect().width;
    bar.style.transition = "none"; bar.style.transform = "scaleX(" + (full ? w / full : 0) + ")";
    return Math.max(0, 1 - (Date.now() - tStart) / (cur.total * 1000));
  }
  function timeUp(){
    if (locked) return;
    if (cur.kind === "order"){ finishOrder(true); return; }
    locked = true; stopTimer(); revealChoice(-1); result(false, 0, "⏰ נגמר הזמן!");
  }

  // ---------- choice questions ----------
  function answerChoice(i, b){
    if (locked) return; locked = true;
    var frac = stopTimer(), o = cur.opts[i];
    revealChoice(i);
    if (o.ok){ var p = 500 + Math.round(500 * frac); result(true, p, null); }
    else result(false, 0, null);
  }
  function revealChoice(i){
    var btns = $("answers").querySelectorAll(".ans");
    cur.opts.forEach(function(o, k){
      var b = btns[k]; if (!b) return; b.disabled = true;
      if (o.ok){ b.classList.add("right"); b.insertAdjacentHTML("beforeend", '<span class="mark">✅</span>'); }
      else if (k === i){ b.classList.add("wrong"); b.insertAdjacentHTML("beforeend", '<span class="mark">❌</span>'); }
      else b.classList.add("dim");
    });
  }

  // ---------- order ----------
  function tapTile(it){
    if (locked) return;
    var k = cur.picked.indexOf(it);
    if (k >= 0) cur.picked.splice(k, 1); else cur.picked.push(it);
    if (cur.picked.length === cur.tiles.length - 1){ // last one is forced: fill it in
      cur.tiles.forEach(function(t){ if (cur.picked.indexOf(t) < 0) cur.picked.push(t); });
    }
    SFX.tap(); paintTiles();
    if (cur.picked.length === cur.tiles.length) flipTo(cur.picked);
  }
  function paintTiles(){
    cur.tiles.forEach(function(t){
      var k = cur.picked.indexOf(t), n = t.el.querySelector(".num");
      t.el.classList.toggle("on", k >= 0); n.textContent = k >= 0 ? (k + 1) : "";
    });
    var c = $("oCheck"), all = cur.picked.length === cur.tiles.length;
    c.disabled = !all; c.classList.toggle("ready", all);
  }
  function flipTo(order){ // FLIP-animate tiles into the given order
    var L = $("olist"), first = order.map(function(t){ return t.el.getBoundingClientRect().top; });
    order.forEach(function(t){ L.appendChild(t.el); });
    order.forEach(function(t, i){
      var dy = first[i] - t.el.getBoundingClientRect().top; if (!dy) return;
      t.el.style.animation = "none"; t.el.style.transition = "none"; t.el.style.transform = "translateY(" + dy + "px)";
      void t.el.offsetWidth; t.el.style.transition = "transform .45s cubic-bezier(.2,1.2,.4,1)"; t.el.style.transform = "";
    });
  }
  function finishOrder(timedOut){
    locked = true; var frac = stopTimer();
    var picked = cur.picked.slice(), n = cur.tiles.length, right = 0;
    cur.tiles.forEach(function(t){ var k = picked.indexOf(t); if (k === t.pos) right++; });
    var all = right === n;
    cur.tiles.forEach(function(t){
      var k = picked.indexOf(t); t.el.disabled = true;
      t.el.classList.remove("on"); t.el.classList.add(k === t.pos ? "good" : "bad");
    });
    $("oCheck").disabled = true; $("oReset").disabled = true; $("oCheck").classList.remove("ready");
    var p = all ? 500 + Math.round(500 * frac) : Math.round(400 * right / n * (timedOut ? 0.5 : 1));
    setTimeout(function(){
      var correct = cur.tiles.slice().sort(function(a, b){ return a.pos - b.pos; });
      correct.forEach(function(t, i){ t.el.querySelector(".num").textContent = i + 1; if (!all){ t.el.classList.remove("bad"); t.el.classList.add("good"); } });
      flipTo(correct);
    }, all ? 0 : 750);
    if (all) result(true, p, null);
    else result(false, p, timedOut ? "⏰ נגמר הזמן!" : (right >= n / 2 ? "כמעט! " + right + " מתוך " + n + " במקום" : "לא בדיוק…"), right);
  }

  // ---------- result ----------
  function result(ok, p, head, partial){
    if (ok){
      streak++; best = Math.max(best, streak); okN++;
      var bonus = streak >= 2 ? Math.min(streak - 1, 5) * 100 : 0; p += bonus; pts += p;
      SFX.ok(); setBuilt(okN, true); flash("drop", 650); flash("cheer", 1100);
      var icon = "👍", txt = "";
      if (cur.kind === "who"){ var r = cur.d.opts[cur.d.ok]; icon = ICON[r] || "👷"; txt = cur.d.joke ? "נכון!" : r + " בדרך!"; }
      else if (cur.kind === "order") { icon = "🏗️"; txt = "בדיוק לפי הסדר!"; }
      else { icon = "💪"; txt = "נכון!"; }
      setTimeout(function(){ pop(icon, txt); }, 250);
      $("fbHead").textContent = "נכון! \u200E+" + p + (bonus ? "  🔥 רצף " + streak : "");
    } else {
      streak = 0; pts += p || 0; SFX.bad(); flash("fall", 850);
      stage.classList.remove("shake"); void stage.offsetWidth; stage.classList.add("shake");
      var h = head || "לא נכון 😬";
      if (cur.kind === "who") h += " התשובה: " + cur.d.opts[cur.d.ok];
      if (cur.kind === "tf") h += " התשובה: " + (cur.d.a ? "נכון" : "לא נכון");
      if (cur.kind === "order" && p) h += " \u200E+" + p;
      $("fbHead").textContent = h;
    }
    $("fbNote").textContent = cur.d.note || (cur.kind === "order" && !ok ? "ככה זה בסדר הנכון ⬆️" : "");
    var fb = $("feedback"); fb.className = "feedback " + (ok ? "ok" : "no"); fb.hidden = false;
    $("nextBtn").textContent = idx + 1 < round.length ? "הבא ←" : "לתוצאות 🏁";
    updHud(true);
    setTimeout(function(){ try { fb.scrollIntoView({ behavior: "smooth", block: "nearest" }); } catch(e){} }, 150);
    window.__game.last = { ok: ok, p: p };
  }

  // ---------- end ----------
  function end(){
    clearTimeout(tTimer); clearInterval(tickTimer);
    show("end");
    var n = round.length, r = RANKS[0];
    RANKS.forEach(function(x){ if (okN >= x[0]) r = x; });
    $("rank").textContent = r[1]; $("okN").textContent = okN; $("totN").textContent = n;
    $("endPts").textContent = pts; $("bestStreak").textContent = best; $("rankLine").textContent = r[2];
    setBuilt(okN, false);
    var url = location.origin + location.pathname;
    $("shareBtn").href = "https://wa.me/?text=" + encodeURIComponent("אני הצלחתי " + okN + " מתוך " + n + " (" + pts + " נקודות) במשחק \"מי בונה את הבית?\" של *מוקד עבודה עברית* 👷 וקיבלתי את התואר " + r[1] + "! אתגרו חברים — בואו נראה אם תבנו בית יותר טוב ממני 👇 " + url);
    SFX.end(); confetti(okN >= 7 ? 1 : 0.5);
  }

  // ---------- confetti ----------
  function confetti(power){
    var c = $("confetti"), x = c.getContext("2d"), W = c.width = innerWidth * (devicePixelRatio || 1), H = c.height = innerHeight * (devicePixelRatio || 1);
    var cols = ["#e8743b","#4a9d8e","#2e2b52","#d9a878","#f3c26b","#ffffff"], ps = [], N = Math.round(160 * power), s = devicePixelRatio || 1;
    for (var i = 0; i < N; i++) ps.push({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .35, vx: (Math.random() - .5) * 18 * s, vy: (-Math.random() * 16 - 6) * s, w: (6 + Math.random() * 6) * s, h: (8 + Math.random() * 8) * s, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length] });
    var t0 = Date.now();
    (function f(){
      x.clearRect(0, 0, W, H); var alive = false;
      ps.forEach(function(p){ p.vy += .45 * s; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.r += p.vr; if (p.y < H + 20) alive = true;
        x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 2))); x.restore(); });
      if (alive && Date.now() - t0 < 6000) requestAnimationFrame(f); else x.clearRect(0, 0, W, H);
    })();
  }

  // ---------- wire ----------
  $("startBtn").addEventListener("click", function(){ SFX.tap(); start(); });
  $("nextBtn").addEventListener("click", function(){ idx++; if (idx < round.length) renderQ(); else end(); });
  $("againBtn").addEventListener("click", function(){ start(); });
  $("shareBtn").href = "https://wa.me/?text=" + encodeURIComponent("משחק מקצועות הבנייה של *מוקד עבודה עברית* 👷 מי עושה מה, ובאיזה סדר? בואו נראה אם תבנו את הבית — " + location.origin + location.pathname);
  setBuilt(12, false); // intro shows the finished house
  // intro: replay building the house piece by piece for some life
  (function introBuild(){
    var n = 0; setBuilt(0, false);
    var iv = setInterval(function(){ if (!$("intro").hidden){ n = n >= 12 ? 0 : n + 1; setBuilt(n, n > 0); if (n === 12) flash("cheer", 1100); } else clearInterval(iv); }, 650);
  })();

  // test hooks
  window.__game = {
    cur: function(){ return cur; }, idx: function(){ return idx; }, state: function(){ return { okN: okN, pts: pts, streak: streak, n: round.length }; },
    correctIndex: function(){ if (!cur || !cur.opts) return -1; for (var i = 0; i < cur.opts.length; i++) if (cur.opts[i].ok) return i; return -1; },
    orderTexts: function(){ return cur.d.items.slice(); },
    forceKinds: function(kinds){ round = kinds.map(function(k, i){ return { kind: k, d: shuffle(D[k])[0] }; }); idx = 0; renderQ(); }
  };
  var dm = /[?&]demo=end(\d+)/.exec(location.search);
  if (dm){ round = pick(); okN = Math.min(+dm[1], ROUND); pts = okN * 820; best = Math.min(okN, 5); end(); }
})();
