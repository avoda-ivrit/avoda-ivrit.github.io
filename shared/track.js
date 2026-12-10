/* מוקד עבודה עברית — מעקב כניסות ונתונים למשחקים.
   לא נאסף שום מידע אישי: רק מזהה אקראי של הדפדפן, סוג מכשיר ומקור ההגעה.
   הקובץ נטען אחרי script.js של המשחק ומאזין לאירועים בלי לשנות את המשחק עצמו. */
(function () {
  "use strict";
  var me = document.currentScript;
  var GAME = (me && me.getAttribute("data-game")) || "unknown";
  var CFG = window.AVODA_CONFIG || {};
  var ENDPOINT = CFG.endpoint || "";

  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  var vid = "";
  try { vid = localStorage.getItem("av_vid") || ""; if (!vid) { vid = rid(); localStorage.setItem("av_vid", vid); } } catch (e) { vid = rid(); }
  var sid = rid();

  function device() {
    var ua = navigator.userAgent || "";
    if (/iPad|Tablet/i.test(ua)) return "טאבלט";
    if (/Mobi|Android|iPhone/i.test(ua)) return "נייד";
    return "מחשב";
  }
  function source() {
    var p = /[?&](?:utm_source|src|ref)=([^&#]+)/.exec(location.search);
    if (p) { try { return decodeURIComponent(p[1]).slice(0, 40); } catch (e) { return p[1].slice(0, 40); } }
    var r = document.referrer || "";
    if (!r) return "ישיר / וואטסאפ";
    try {
      var h = new URL(r).hostname.replace(/^www\./, "");
      if (h === location.hostname) return "פנימי";
      if (/facebook|fb\.com/.test(h)) return "פייסבוק";
      if (/instagram/.test(h)) return "אינסטגרם";
      if (/whatsapp|wa\.me/.test(h)) return "וואטסאפ";
      if (/(^|\.)t\.co$|twitter|x\.com/.test(h)) return "X (טוויטר)";
      if (/google/.test(h)) return "גוגל";
      if (/avodaivrit/.test(h)) return "אתר המוקד";
      return h.slice(0, 40);
    } catch (e) { return "אחר"; }
  }
  var SRC = source(), DEV = device();

  function send(type, extra) {
    var d = { g: GAME, t: type, vid: vid, sid: sid, src: SRC, dev: DEV };
    if (extra) for (var k in extra) if (Object.prototype.hasOwnProperty.call(extra, k)) d[k] = extra[k];
    if (CFG.debug && window.console) console.log("[avoda-track]", d);
    if (!ENDPOINT) return;
    var body = JSON.stringify(d);
    // credentials:"omit" so visitors signed in to several Google accounts are not redirected away
    try {
      fetch(ENDPOINT, { method: "POST", mode: "no-cors", credentials: "omit", keepalive: true, headers: { "Content-Type": "text/plain;charset=utf-8" }, body: body }).catch(function () {});
      return;
    } catch (e) {}
    try { if (navigator.sendBeacon) navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "text/plain;charset=utf-8" })); } catch (e) {}
  }
  window.__avodaTrack = send;

  function $(id) { return document.getElementById(id); }
  // run cb each time element el goes from hidden to visible
  function onShow(el, cb) {
    if (!el) return;
    var was = !el.hidden;
    new MutationObserver(function () {
      var now = !el.hidden;
      if (now && !was) { try { cb(); } catch (e) {} }
      was = now;
    }).observe(el, { attributes: true, attributeFilter: ["hidden"] });
  }

  send("visit", { path: location.pathname });

  // clicks: start, play again, share, contact
  document.addEventListener("click", function (ev) {
    var t = ev.target && ev.target.closest ? ev.target.closest("button,a") : null;
    if (!t) return;
    if (t.id === "startBtn") send("start", { how: "new" });
    else if (t.id === "againBtn") send("start", { how: "again" });
    else if (t.id === "moreBtn") send("start", { how: "more" });
    else if (t.id === "shareBtn") send("share");
    else if (t.tagName === "A") {
      var h = t.getAttribute("href") || "";
      if (/wa\.me\/972535464544/.test(h)) send("cta", { what: "הגרלה" });
      else if (/^tel:/.test(h)) send("cta", { what: "טלפון" });
      else if (/avodaivrit\.co\.il/.test(h)) send("cta", { what: "אתר המוקד" });
    }
  }, true);

  if (GAME === "quiz") {
    var QS = window.QUOTES || [];
    function qid(text) { for (var i = 0; i < QS.length; i++) if (QS[i].quote_he === text) return QS[i]; return null; }
    onShow($("reveal"), function () {
      var q = qid(($("quote") || {}).textContent || "");
      var ok = !$("reveal").classList.contains("isbad");
      var picked = document.querySelector("#answers .ans.wrong");
      send("answer", {
        q: q ? "#" + q.n + " " + q.quote_he.slice(0, 60) : (($("quote") || {}).textContent || "").slice(0, 60),
        who: q ? q.who : "", ok: ok, pick: picked ? picked.textContent : ""
      });
    });
    onShow($("end"), function () {
      send("finish", { score: +($("finalScore").textContent || 0), total: +($("finalTotal").textContent || 0) });
    });
  }

  if (GAME === "builders") {
    var KIND = { order: "סדר נכון", who: "למי תקרא", tf: "נכון/לא נכון" };
    onShow($("feedback"), function () {
      var G = window.__game, cur = G && G.cur ? G.cur() : null, last = (G && G.last) || {};
      var timeUp = /נגמר הזמן/.test(($("fbHead") || {}).textContent || "");
      send("answer", {
        q: cur && cur.d ? cur.d.q : "", kind: cur ? (KIND[cur.kind] || cur.kind) : "",
        ok: !!last.ok, pts: last.p || 0, timeout: timeUp
      });
    });
    onShow($("end"), function () {
      send("finish", {
        score: +($("okN").textContent || 0), total: +($("totN").textContent || 0),
        pts: +($("endPts").textContent || 0), rank: ($("rank").textContent || "").trim()
      });
    });
  }
})();
