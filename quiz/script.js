(function(){
  "use strict";
  var ROUND = 10, HOUSE = 7;
  var ALL = (window.QUOTES || []).filter(function(q){ return q && q.quote_he && q.who && q.wrong_answers && q.wrong_answers.length >= 3; });
  var FACES = {"דוד בן-גוריון":"bengurion","א\"ד גורדון":"gordon","ברל כצנלסון":"katznelson","הרב אברהם יצחק הכהן קוק":"kook","הרב בן-ציון מאיר חי עוזיאל":"uziel","יוסף חיים ברנר":"brenner","זאב ז'בוטינסקי":"jabotinsky","מנחם אוסישקין":"ussishkin","ארתור רופין":"ruppin","חיים ארלוזורוב":"arlosoroff","אחד העם":"ahadhaam"};
  // per caricature: canvas w,h and the held stone box (% of the image): left, top, width, height
  var GEO = {"ahadhaam": [231, 420, 6.92, 41.24, 62.77, 19.05], "arlosoroff": [260, 420, 21.01, 44.76, 60.77, 20.71], "bengurion": [268, 420, 38.09, 40.87, 58.96, 22.14], "brenner": [230, 420, 56.43, 38.9, 38.7, 18.81], "gordon": [231, 420, 30.18, 32.3, 54.98, 18.33], "jabotinsky": [242, 420, 10.81, 35.21, 30.99, 18.33], "katznelson": [220, 420, 36.4, 41.41, 57.27, 16.67], "kook": [227, 420, 11.6, 40.7, 33.48, 20.95], "ruppin": [224, 420, 10.54, 35.4, 64.73, 21.43], "ussishkin": [264, 420, 44.51, 28.27, 50.76, 19.05], "uziel": [243, 420, 13.35, 41.93, 40.33, 23.1]};
  // where each stage lands on the house SVG (viewBox 310x170)
  var TARGET = {1:[100,145],2:[100,118],3:[100,128],4:[63,108],5:[100,66],6:[136,52],7:[116,18],8:[226,142],9:[263,70],10:[245,131]};
  var deck = [], round = [], idx = 0, score = 0, answered = false, crew = [], timers = [];
  var $ = function(id){ return document.getElementById(id); };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (/[?&]motion=1/.test(location.search)) reduce = false;

  // image format: WebP when the browser decodes lossy WebP with alpha, PNG otherwise (and PNG on any load error)
  var EXT = /[?&]forcepng=1/.test(location.search) ? "png" : "webp";
  if (EXT === "webp"){
    var probe = new Image();
    probe.onload = function(){ if (!(probe.width > 0)) EXT = "png"; };
    probe.onerror = function(){ EXT = "png"; };
    probe.src = "data:image/webp;base64,UklGRlgAAABXRUJQVlA4WAoAAAAQAAAAAAAAAAAAQUxQSAIAAAAAgFZQOCAwAAAA0AEAnQEqAQABAAFAJiWgAnS6AfgAA7AA/vLrf/zYFc1z7/f/0uD9Lg/S4P/SkAAA";
  }
  function setSrc(img, base){
    img.onerror = function(){ if (/\.webp$/.test(img.getAttribute("src") || "")){ img.onerror = null; img.src = base + ".png"; } };
    img.src = base + "." + EXT;
  }
  function faceBase(who, empty){ var k = FACES[who]; return k ? "assets/c/" + k + (empty ? "_e" : "") : ""; }
  function preload(who){ [0,1].forEach(function(e){ var b = faceBase(who, e); if (b){ var i = new Image(); setSrc(i, b); } }); }

  function shuffle(a){ a = a.slice(); for (var i = a.length - 1; i > 0; i--){ var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function show(id){ ["intro","quiz","end"].forEach(function(s){ $(s).hidden = (s !== id); }); window.scrollTo(0,0); }
  function later(fn, ms){ timers.push(setTimeout(fn, ms)); }
  function clearTimers(){ timers.forEach(clearTimeout); timers = []; }

  function mount(el){ if (!el.firstChild) el.appendChild(document.importNode($("houseTpl").content, true)); return el; }
  function setHouse(el, n, dropStage){
    mount(el);
    Array.prototype.forEach.call(el.querySelectorAll(".st"), function(g){
      var s = +g.getAttribute("data-s");
      g.classList.toggle("on", s <= n);
      g.classList.remove("drop");
      if (s === dropStage && !reduce){ void el.offsetWidth; g.classList.add("drop"); }
    });
    el.classList.toggle("full", n >= HOUSE);
  }

  setTimeout(function(){ Object.keys(FACES).forEach(preload); }, 800);

  function nextRound(fresh){
    if (fresh) deck = [];
    if (deck.length < ROUND){
      var have = deck.map(function(q){ return q.quote_he; });
      deck = deck.concat(shuffle(ALL.filter(function(q){ return have.indexOf(q.quote_he) < 0; })));
    }
    round = deck.splice(0, Math.min(ROUND, deck.length));
    idx = 0; score = 0; crew = [];
    setHouse($("miniHouse"), 0);
    show("quiz"); renderQ();
  }

  var YARD = ["גינה","עץ","נדנדה"];
  function stoneLine(){
    if (score <= HOUSE) return "אבנים בבית: " + score + "/" + HOUSE;
    return "הבית שלם ✓ · לחצר: " + YARD.slice(0, score - HOUSE).join(", ");
  }

  function renderQ(){
    var q = round[idx]; answered = false;
    clearTimers(); resetScene();
    preload(q.who);
    $("qCount").textContent = "שאלה " + (idx + 1) + " מתוך " + round.length;
    $("score").textContent = stoneLine();
    $("barFill").style.width = (idx / round.length * 100) + "%";
    $("quote").textContent = q.quote_he;
    var opts = shuffle([q.who].concat(q.wrong_answers.slice(0,3)));
    var box = $("answers"); box.innerHTML = "";
    opts.forEach(function(name){
      var b = document.createElement("button");
      b.type = "button"; b.className = "ans"; b.textContent = name;
      b.dataset.correct = (name === q.who) ? "1" : "0";
      b.addEventListener("click", function(){ pick(b, q); });
      box.appendChild(b);
    });
    $("reveal").hidden = true;
    window.scrollTo(0,0);
  }

  // ---------- the builder scene ----------
  function resetScene(){
    var fig = $("fig"), st = $("stone"), pf = $("puff");
    fig.className = "fig"; fig.hidden = true;
    st.hidden = true; st.className = "stone"; st.style.transform = "";
    pf.hidden = true; pf.className = "puff";
    $("scene").classList.remove("good","bad","shake");
  }
  function ptInScene(x, y){ var r = $("scene").getBoundingClientRect(); return [x - r.left, y - r.top]; }
  function houseTarget(stage){
    var svg = $("sceneHouse").querySelector("svg"), r = svg.getBoundingClientRect();
    var s = Math.min(r.width / 310, r.height / 170), ox = r.left + (r.width - 310 * s) / 2, oy = r.top + (r.height - 170 * s) / 2;
    var t = TARGET[stage] || [100,120];
    return ptInScene(ox + t[0] * s, oy + t[1] * s);
  }
  function handBox(){ var r = $("fig").querySelector(".hand").getBoundingClientRect(); var p = ptInScene(r.left, r.top); return [p[0], p[1], r.width, r.height]; }
  // tween the stone along a path; f(t) -> [x, y, rotation]
  function fly(el, ms, f, done){
    var t0 = null;
    function put(p){ el.style.transform = "translate3d(" + p[0].toFixed(1) + "px," + p[1].toFixed(1) + "px,0) rotate(" + p[2].toFixed(1) + "deg)"; }
    put(f(0)); el.style.visibility = "";
    function step(ts){
      if (t0 === null) t0 = ts;
      var t = Math.min(1, (ts - t0) / ms), p = f(t);
      put(p);
      if (t < 1) requestAnimationFrame(step); else if (done) done();
    }
    requestAnimationFrame(step);
  }
  function whenReady(imgs, cb){
    var left = imgs.length, fired = false;
    function one(){ if (--left <= 0 && !fired){ fired = true; cb(); } }
    imgs.forEach(function(i){ if (i.complete && i.naturalWidth) one(); else { i.addEventListener("load", one); i.addEventListener("error", one); } });
    setTimeout(function(){ if (!fired){ fired = true; cb(); } }, 1500);
  }

  function playScene(q, ok){
    var scene = $("scene"), fig = $("fig"), full = $("builder"), empty = $("builderE"), stone = $("stone"), puff = $("puff");
    var k = FACES[q.who], g = GEO[k];
    if (!k){ setHouse($("sceneHouse"), score); return; }
    setSrc(full, faceBase(q.who)); setSrc(empty, faceBase(q.who, 1));
    full.alt = "קריקטורה של " + q.who; empty.alt = "";
    fig.style.width = (fig.offsetHeight || 170) * g[0] / g[1] + "px";
    var hand = fig.querySelector(".hand");
    var natR = ["bengurion", "gordon", "katznelson", "brenner", "ussishkin"].indexOf(FACES[q.who]) >= 0;
    var mir = ok ? natR : !natR; // correct: face the house (left); wrong: back to the house
    fig.classList.toggle("mirror", mir);
    hand.style.left = (mir ? (100 - g[2] - g[4]) : g[2]) + "%"; hand.style.top = g[3] + "%"; hand.style.width = g[4] + "%"; hand.style.height = g[5] + "%";
    setHouse($("sceneHouse"), ok ? score - 1 : score);
    scene.classList.add(ok ? "good" : "bad");
    fig.hidden = false;
    var fw = fig.offsetHeight * g[0] / g[1];
    fig.style.width = fw + "px";
    // stand just to the right of the spot being built
    var sw0 = scene.clientWidth, tx = houseTarget(ok ? Math.max(1, score) : Math.max(1, score))[0];
    var stopX = ok ? (score > HOUSE ? sw0 : Math.max(tx, houseTarget(4)[0] + 70) + 18) : sw0 * 0.5;
    fig.style.right = Math.max(2, Math.min(sw0 - fw - 2, sw0 - stopX - fw)) + "px";
    if (reduce){
      fig.classList.add("still");
      if (ok){ fig.classList.add("released"); setHouse($("sceneHouse"), score); }
      return;
    }
    whenReady([full, empty], function(){
      void fig.offsetWidth;
      fig.classList.add("walk");
      if (ok){
        later(function(){ fig.classList.add("bend"); }, 950);
        later(function(){
          var hb = handBox(), tg = houseTarget(score);
          var sw = Math.max(18, Math.min(hb[2], 44)), sh = Math.max(12, Math.min(hb[3], 26));
          stone.style.width = sw + "px"; stone.style.height = sh + "px";
          var x0 = hb[0] + (hb[2] - sw) / 2, y0 = hb[1] + (hb[3] - sh) / 2, x1 = tg[0] - sw / 2, y1 = tg[1] - sh / 2;
          var peak = Math.min(y0, y1) - 46;
          fig.classList.add("released");
          stone.style.visibility = "hidden"; stone.hidden = false;
          fly(stone, 620, function(t){
            var e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
            var x = x0 + (x1 - x0) * e;
            var y = (1 - e) * (1 - e) * y0 + 2 * (1 - e) * e * peak + e * e * y1;
            return [x, y, -180 * e];
          }, function(){
            stone.hidden = true;
            puff.style.left = tg[0] + "px"; puff.style.top = tg[1] + "px";
            puff.hidden = false; puff.className = "puff"; void puff.offsetWidth; puff.className = "puff go";
            setHouse($("sceneHouse"), score, score);
            fig.classList.remove("bend"); fig.classList.add("cheer");
          });
        }, 1230);
      } else {
        later(function(){ fig.classList.add("trip"); }, 900);
        later(function(){
          var hb = handBox(), sr = scene.getBoundingClientRect();
          var sw = Math.max(18, Math.min(hb[2], 44)), sh = Math.max(12, Math.min(hb[3], 26));
          stone.style.width = sw + "px"; stone.style.height = sh + "px";
          var x0 = hb[0] + (hb[2] - sw) / 2, y0 = hb[1] + (hb[3] - sh) / 2, ground = sr.height - 8 - sh;
          fig.classList.add("released");
          stone.style.visibility = "hidden"; stone.hidden = false;
          fly(stone, 1050, function(t){
            var x, y, r;
            if (t < .38){ var u = t / .38; x = x0 - 10 * u; y = y0 + (ground - y0) * u * u; r = -40 * u; }
            else if (t < .58){ var v = (t - .38) / .2; x = x0 - 10 + 30 * v; y = ground - 22 * Math.sin(Math.PI * v); r = -40 + 120 * v; }
            else { var w = (t - .58) / .42; x = x0 + 20 + (sr.width - x0) * w; y = ground; r = 80 + 420 * w; }
            return [x, y, r];
          }, function(){ stone.hidden = true; });
          later(function(){ scene.classList.add("shake"); }, 380);
        }, 1080);
      }
    });
  }

  function pick(btn, q){
    if (answered) return; answered = true;
    var ok = btn.dataset.correct === "1";
    if (ok){ score++; if (crew.indexOf(q.who) < 0) crew.push(q.who); }
    Array.prototype.forEach.call($("answers").children, function(b){
      b.disabled = true;
      if (b.dataset.correct === "1") b.classList.add("correct");
      else if (b === btn) b.classList.add("wrong");
      else b.classList.add("dim");
    });
    $("score").textContent = stoneLine();
    $("barFill").style.width = ((idx + 1) / round.length * 100) + "%";
    setHouse($("miniHouse"), score, ok ? score : 0);
    var r = $("reveal");
    r.classList.toggle("isbad", !ok);
    var v = "לא הפעם…";
    if (ok) v = score < HOUSE ? "נכון! ✓ עוד אבן לבית" : score === HOUSE ? "נכון! ✓ הבית שלם!" : "נכון! ✓ " + ["נוספה גינה","נוסף עץ","נוספה נדנדה"][score - HOUSE - 1] + " לחצר";
    $("verdict").textContent = v;
    var note;
    if (!ok) note = "אופס! האבן נפלה — הפעם לא נוסף כלום לבית";
    else if (score <= HOUSE) note = q.who + " הניח אבן " + score + " מתוך " + HOUSE + (score === HOUSE ? " — הבית שלם! 🏠" : "");
    else note = q.who + [" שתל גינה בחצר 🌷"," נטע עץ בחצר 🌳"," תלה נדנדה בחצר 🎉"][score - HOUSE - 1];
    $("sceneNote").textContent = note;

    var att = $("attrib"); att.innerHTML = "";
    att.appendChild(document.createTextNode("הציטוט " + (q.verb || "נאמר") + " בידי "));
    var s = document.createElement("strong"); s.textContent = q.who; att.appendChild(s);
    $("srcLine").textContent = "ב" + q.source_full;
    $("srcLink").href = q.url;
    $("bgText").textContent = q.background || "";
    $("nextBtn").textContent = (idx + 1 < round.length) ? "לשאלה הבאה" : "לתוצאה";
    clearTimers(); resetScene();
    r.hidden = false;
    playScene(q, ok);
    setTimeout(function(){ $("scene").scrollIntoView({behavior: reduce ? "auto" : "smooth", block:"center"}); }, 350);
  }

  function rating(s, n){
    var p = n ? s / n : 0;
    if (p >= 0.6) return "יפה! יש לך בסיס טוב";
    if (p >= 0.4) return "לא רע — עוד סבב ואתה שם";
    return "יש מה ללמוד — וזה בדיוק הכיף. עוד סבב?";
  }

  function confetti(on){
    var c = $("confetti"); c.innerHTML = "";
    if (!on || reduce) return;
    var cols = ["#e8743b","#4a9d8e","#d9a878","#2e2b52","#2f5aa8"];
    for (var i = 0; i < 46; i++){
      var d = document.createElement("i");
      d.style.left = (Math.random() * 100) + "%";
      d.style.background = cols[i % cols.length];
      d.style.animationDelay = (Math.random() * 1.2) + "s";
      d.style.animationDuration = (2.2 + Math.random() * 1.6) + "s";
      d.style.transform = "rotate(" + (Math.random() * 360) + "deg)";
      c.appendChild(d);
    }
  }

  var END = {
    10: "כל הכבוד! הצלחת מעל ומעבר — גם לבנות את הבית וגם להוסיף גינה, עץ ונדנדה בחצר, הכול בעבודה עברית מלאה! 🏠🌳🎉",
    9: "כל הכבוד! בנית את הבית והוספת לחצר גם גינה וגם עץ — הכול בעבודה עברית! עוד תשובה נכונה אחת והייתה נוספת גם נדנדה — נסה סיבוב נוסף 😉",
    8: "יפה מאוד! בנית את הבית והוספת גם גינה בחצר — בעבודה עברית! בסיבוב הבא אולי תצליח להוסיף גם עץ ונדנדה.",
    7: "הצלחת לבנות את הבית בעבודה עברית! בסיבוב הבא אולי תצליח להוסיף גם גינה, עץ ונדנדה בחצר."
  };
  function end(){
    clearTimers();
    var n = Math.min(score, 10);
    $("finalScore").textContent = score;
    $("finalTotal").textContent = round.length;
    setHouse($("endHouse"), score, score >= HOUSE ? score : 0);
    var m = $("endMsg");
    m.classList.toggle("win", score >= HOUSE);
    m.textContent = END[n] || "לצערנו לא הצלחת להשלים את הבית… אולי בסיבוב נוסף תצליח להשלים את הבית במלואו בעבודה עברית";
    $("rating").textContent = score >= HOUSE ? "" : rating(score, round.length);
    $("rating").hidden = score >= HOUSE;
    $("moreBtn").textContent = "עוד סבב";
    var cr = $("crew"); cr.innerHTML = "";
    crew.forEach(function(w){ var b = faceBase(w); if (!b) return; var i = document.createElement("img"); setSrc(i, b); i.alt = w; i.title = w; cr.appendChild(i); });
    $("shareBtn").href = "https://wa.me/?text=" + encodeURIComponent("אני הצלחתי " + score + " מתוך " + round.length + " במשחק \"מי אמר?\" של העבודה העברית 💪 אני מאתגר אותך — בוא נראה אם תצליח יותר ממני! 👇 " + location.origin + location.pathname);
    show("end");
    confetti(score >= 10);
  }

  setHouse(document.querySelector(".introHouse"), 10);
  $("startBtn").addEventListener("click", function(){ nextRound(true); });
  $("nextBtn").addEventListener("click", function(){ idx++; if (idx < round.length) renderQ(); else end(); });
  $("moreBtn").addEventListener("click", function(){ nextRound(false); });
  $("againBtn").addEventListener("click", function(){ nextRound(true); });

  var url = location.origin + location.pathname;
  $("shareBtn").href = "https://wa.me/?text=" + encodeURIComponent("בוא נראה עד כמה אתה מחובר לעבודה העברית 🤔 משחק \"מי אמר?\" — " + url);

  // test hooks for screenshots: ?demo=end10 / end7 / grid
  var dm = /[?&]demo=end(\d+)/.exec(location.search);
  if (dm){ deck = shuffle(ALL); round = deck.splice(0, ROUND); score = Math.min(+dm[1], ROUND); crew = round.slice(0, score).map(function(q){ return q.who; }).filter(function(w, i, a){ return a.indexOf(w) === i; }); end(); }
  if (/[?&]demo=grid/.test(location.search)){ setTimeout(function(){ deck = shuffle(ALL); round = deck.splice(0, ROUND); score = 10; crew = Object.keys(FACES); end(); }, 300); }
  window.__quiz = { ext: function(){ return EXT; } };
})();
