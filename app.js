(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var form = $("form"), f = form.elements, cfg = DEFAULT_CONFIG;
  var COURSE_START = [2027, 1, 25];

  function money(n) { return "NT$ " + Number(n).toLocaleString("en-US"); }
  function el(tag, text, cls) {
    var n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  }
  function put(parent, nodes) { parent.replaceChildren.apply(parent, nodes); }
  function isFull() { return cfg.capacity > 0 && cfg.remaining <= 0; }
  function endText() {
    var p = cfg.earlyBirdEnd.split("-");
    return p.length === 3 ? Number(p[1]) + "/" + Number(p[2]) + " 前報名適用" : "";
  }

  /* ---------- 依試算表設定更新畫面 ---------- */
  function ticket(title, amount, small, now, strike) {
    var t = el("div", null, "ticket" + (now ? " now" : ""));
    t.append(el("h3", title));
    var a = el("p", null, "amount");
    a.append(el(strike ? "s" : "span", money(amount)));
    t.append(a);
    if (small) t.append(el("small", small));
    return t;
  }
  function weekday(iso) {
    var p = iso.split("-").map(Number);
    return "日一二三四五六".charAt(new Date(p[0], p[1] - 1, p[2]).getDay());
  }
  function endText2() { return "之後恢復原價 " + money(cfg.originalPrice); }
  function fact(list, k, v) { if (v) list.push(el("dt", k), el("dd", v)); }

  // 新版後端會回傳 holdDays（先填表保留名額）；舊版後端仍是先匯款再填表
  function hold() { return Number(cfg.holdDays) || 0; }
  function normalize() {
    if (!cfg.place) cfg.place = DEFAULT_CONFIG.place;
    if (!cfg.terms || !cfg.terms.length) {
      cfg.terms = (hold() ? ["送出報名即保留名額 " + hold() + " 天，請於期限內完成匯款；逾期未匯款將釋出名額。"] : [])
        .concat(DEFAULT_CONFIG.terms);
    }
  }

  function render() {
    normalize();
    var full = isFull();
    $("tickets").className = "tickets" + (cfg.isEarlyBird ? " two" : "");
    put($("tickets"), cfg.isEarlyBird
      ? [ticket("早鳥價", cfg.earlyPrice, [endText(), "現省 " + money(cfg.originalPrice - cfg.earlyPrice)].filter(Boolean).join("，"), true),
         ticket("原價", cfg.originalPrice, "", false, true)]
      : [ticket("報名費用", cfg.originalPrice, "", true)]);

    var facts = [];
    fact(facts, "課程日期", "1/25（一）– 1/30（六），共六天");
    fact(facts, "上課時間", cfg.time);
    fact(facts, "上課地點", cfg.place);
    if (full) fact(facts, "名額", "已額滿，可登記候補");
    put($("facts"), facts);

    $("apply-lead").textContent = !cfg.open ? "目前未開放報名，開放時間請留意官方 LINE。"
      : full ? "名額已滿。留下資料登記候補，有名額會主動聯繫你，現在不需要匯款。"
        : hold() ? "先填表保留名額，" + hold() + " 天內完成匯款即可，查帳後會寄出報名成功信。"
          : cfg.bank ? "先完成匯款再填表，查帳後會寄出報名成功信。"
            : "送出後，工作人員會與你聯繫繳費方式。";
    var note = document.querySelector(".cta-note");
    note.hidden = !hold();
    note.textContent = "先填表保留名額，" + hold() + " 天內匯款即可";

    $("hero-plan").textContent = cfg.isEarlyBird ? "早鳥價" : "報名費用";
    $("hero-price").textContent = money(cfg.price);
    $("hero-orig").textContent = cfg.isEarlyBird ? money(cfg.originalPrice) : "";
    $("hero-note").textContent = cfg.isEarlyBird && cfg.earlyBirdEnd ? endText().replace(" 前報名適用", "（" + weekday(cfg.earlyBirdEnd) + "）前報名適用") + "，" + endText2() : "";
    // 「上課地點」可寫成「名稱（地址）」：首屏名稱大字、地址小字
    var re = /^(.*?)\s*[（(](.+)[）)]$/, pm = re.exec(cfg.place || ""), dm = re.exec(DEFAULT_CONFIG.place);
    $("hero-place").textContent = pm ? pm[1] : cfg.place;
    var addr = pm ? pm[2] : dm && dm[1] === cfg.place ? dm[2] : "";
    $("hero-addr").hidden = !addr;
    if (addr) {
      $("hero-addr").textContent = addr;
      $("hero-addr").href = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(addr);
    }
    if (cfg.capacity) $("hero-cap").textContent = full ? "已額滿，可登記候補" : "寒假限定，限額 " + cfg.capacity + " 位";
    form.hidden = !cfg.open;
    $("payment").hidden = full;
    $("plan").textContent = cfg.plan;
    $("total").textContent = money(cfg.price);
    renderBank(full);

    var terms = [];
    if (cfg.terms.length) {
      var ul = el("ul", null, "terms");
      cfg.terms.forEach(function (t) { ul.append(el("li", t)); });
      terms.push(ul);
    }
    put($("terms"), terms);
    $("agree-text").textContent = (cfg.terms.length ? "我已閱讀並同意以上報名須知，" : "") +
      "我同意 MIXCIN 為報名審核、課程聯繫與行政作業使用以上個人資料。未滿 18 歲者，已取得家長或監護人同意報名。";
    $("submit").firstElementChild.textContent = full ? "登記候補" : "送出報名";
    $("bar-price").textContent = full ? "已額滿，可候補" : cfg.plan + " " + money(cfg.price);
    if (cfg.line) {
      $("line").href = cfg.line;
      document.querySelectorAll(".js-line").forEach(function (a) { a.href = cfg.line; });
    }
  }

  function accountBox() {
    var dl = el("dl", null, "account");
    var copy = el("button", "複製");
    copy.type = "button";
    copy.addEventListener("click", function () {
      navigator.clipboard.writeText(cfg.bank.account).then(function () { copy.textContent = "已複製"; },
        function () { copy.textContent = "請長按帳號複製"; });
    });
    var acc = el("dd", cfg.bank.account);
    acc.append(copy);
    dl.append(el("dt", "銀行"), el("dd", cfg.bank.name), el("dt", "戶名"), el("dd", cfg.bank.holder), el("dt", "帳號"), acc);
    return dl;
  }

  function renderBank(full) {
    var box = $("bank"), kept = f.remitLast5 ? f.remitLast5.value : "";
    if (!cfg.bank || full) {
      put(box, [el("p", full ? "目前額滿，登記候補不需要匯款。" : hold() ? "送出報名後會為你保留名額 " + hold() + " 天，工作人員會提供繳費方式。"
        : "送出報名後，工作人員會透過 LINE 或 Email 提供繳費方式。", "note")]);
      return;
    }
    var label = el("label", null, "f"), input = el("input");
    input.name = "remitLast5"; input.inputMode = "numeric"; input.maxLength = 5; input.value = kept;
    var span = el("span", "匯款帳號末五碼 ");
    if (hold()) span.append(el("i", "已匯款再填，還沒匯款可以先空著"));
    input.required = !hold();
    label.append(span, input, el("small", "你轉出帳號的最後 5 位數字"));
    var lead = hold() ? [el("p", "送出報名後會為你保留名額 " + hold() + " 天，期限內完成匯款即可。", "note")] : [];
    put(box, lead.concat([accountBox(), label]));
  }

  /* ---------- 表單 ---------- */
  function isMinor() {
    var b = f.birthday.value.split("-").map(Number);
    if (b.length !== 3) return false;
    var s = COURSE_START;
    return s[0] - b[0] - (s[1] < b[1] || (s[1] === b[1] && s[2] < b[2]) ? 1 : 0) < 18;
  }
  f.birthday.addEventListener("change", function () { $("guardian").hidden = !isMinor(); });

  function digits(v) { return v.replace(/\D/g, ""); }
  function mark(input, text) {
    var host = input.closest("label"), old = host.querySelector(".msg");
    if (old) old.remove();
    input.removeAttribute("aria-invalid");
    input.removeAttribute("aria-describedby");
    if (!text) return;
    var m = el("strong", text, "msg");
    m.id = "msg-" + input.name;
    input.setAttribute("aria-invalid", "true");
    input.setAttribute("aria-describedby", m.id);
    (input.type === "checkbox" ? host.lastElementChild : host).append(m);
  }
  function check() {
    var minor = isMinor(), first = null;
    var rules = {
      name: f.name.value.trim() ? "" : "請填寫姓名",
      birthday: f.birthday.value && f.birthday.validity.valid ? "" : "請選擇正確的生日",
      phone: /^09\d{8}$/.test(digits(f.phone.value)) ? "" : "請填 09 開頭的 10 位數字",
      email: /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(f.email.value.trim()) ? "" : "請填寫正確的 Email",
      lineId: f.lineId.value.trim() ? "" : "請填寫 LINE ID",
      guardianName: !minor || f.guardianName.value.trim() ? "" : "請填寫家長姓名",
      guardianRelation: !minor || f.guardianRelation.value ? "" : "請選擇關係",
      guardianPhone: !minor || /^09\d{8}$/.test(digits(f.guardianPhone.value)) ? "" : "請填 09 開頭的 10 位數字",
      remitLast5: !f.remitLast5 || (hold() && !f.remitLast5.value.trim()) || /^\d{5}$/.test(f.remitLast5.value.trim()) ? ""
        : hold() ? "請填 5 位數字，還沒匯款可以先空著" : "請填 5 位數字",
      agree: f.agree.checked ? "" : "請勾選同意後再送出"
    };
    Object.keys(rules).forEach(function (k) {
      if (!f[k]) return;
      mark(f[k], rules[k]);
      if (rules[k] && !first) first = f[k];
    });
    if (first) first.focus();
    return !first;
  }
  form.addEventListener("input", function (e) { if (e.target.getAttribute("aria-invalid")) mark(e.target, ""); });

  function showError(text) { $("error").textContent = text || ""; $("error").hidden = !text; }

  // 同一次填寫用同一組提交碼，網路中斷後重送也不會重複報名
  var submissionId = Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 12);

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    showError("");
    if (!check()) return;
    if (!GAS_URL) { showError("報名系統尚未開通，請先透過官方 LINE 報名。"); return; }

    var minor = isMinor(), data = { submissionId: submissionId, priceShown: cfg.price, agree: true };
    ["name", "stageName", "birthday", "phone", "email", "lineId", "instagram", "source", "dance", "vocal", "message", "website"]
      .forEach(function (k) { data[k] = f[k].value; });
    if (minor) ["guardianName", "guardianRelation", "guardianPhone"].forEach(function (k) { data[k] = f[k].value; });
    data.remitLast5 = f.remitLast5 ? f.remitLast5.value.trim() : "";

    var btn = $("submit");
    btn.disabled = true;
    btn.firstElementChild.textContent = "送出中，請稍候";
    fetch(GAS_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(data) })
      .then(function (r) { return r.json(); })
      .then(function (res) {
        btn.disabled = false;
        if (res.config) cfg = res.config;
        render();
        if (res.success) finish(res); else showError(res.error || "送出失敗，請再試一次。");
      })
      .catch(function () {
        btn.disabled = false;
        render();
        showError("沒有收到系統回應。請檢查網路後再按一次送出，不會重複報名。");
      });
  });

  function finish(res) {
    var waiting = res.status === "候補", unpaid = res.status === "待匯款", nodes = [
      el("h3", waiting ? "已為你登記候補" : unpaid ? "已為你保留名額" : "已收到你的報名"),
      el("p", res.id, "id")
    ];
    if (waiting) {
      nodes.push(el("p", "有名額釋出時，工作人員會主動與你聯繫。請先不要匯款；如果已經匯款，請聯絡官方 LINE。"));
    } else if (unpaid) {
      nodes.push(el("p", "請在 " + res.payBy + "前匯款 " + money(res.price || cfg.price) + "，匯款後到官方 LINE 回報報名編號與匯款帳號末五碼，查帳後會寄出報名成功信。"));
      if (cfg.bank) nodes.push(accountBox());
    } else {
      nodes.push(el("p", "我們會核對你的匯款末五碼，確認後寄出報名成功信。"));
    }
    nodes.push(el("p", "確認信會寄到 " + f.email.value.trim() + "，沒看到的話請檢查垃圾郵件。"));
    if (cfg.line) {
      var a = el("a", null, "line-btn");
      a.href = cfg.line; a.target = "_blank"; a.rel = "noopener";
      a.textContent = unpaid ? "匯款後到 LINE 回報" : "加入官方 LINE";
      nodes.push(a);
    }
    put($("done"), nodes);
    form.hidden = true;
    $("apply-lead").hidden = true;
    $("done").hidden = false;
    $("done").focus();
    finished = true;
    $("bar").hidden = true;
  }

  /* ---------- 課程表 ---------- */
  var tabs = document.querySelectorAll(".sched-tabs button");
  function showGroup(i) {
    put($("sched"), [buildSchedule(SCHEDULE[i])]);
    tabs.forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.group === String(i))); });
  }
  tabs.forEach(function (b) { b.addEventListener("click", function () { showGroup(Number(b.dataset.group)); }); });
  showGroup(0);

  /* ---------- 影片與底部列 ---------- */
  var video = $("stage"), sound = $("sound"), finished = false;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) video.controls = true;
  else video.play().catch(function () { video.controls = true; });
  sound.addEventListener("click", function () {
    video.muted = !video.muted;
    if (!video.muted) video.play();
    sound.textContent = video.muted ? "開啟聲音" : "關閉聲音";
    sound.setAttribute("aria-pressed", String(!video.muted));
  });

  var seen = { hero: true, apply: false };
  var io = new IntersectionObserver(function (list) {
    list.forEach(function (x) { seen[x.target.id === "apply" ? "apply" : "hero"] = x.isIntersecting; });
    $("bar").hidden = seen.hero || seen.apply || finished || !cfg.open;
  });
  io.observe(document.querySelector(".hero-copy"));
  io.observe($("apply"));

  render();
  if (GAS_URL) {
    fetch(GAS_URL).then(function (r) { return r.json(); }).then(function (res) {
      if (res.success && !finished) { cfg = res.config; render(); }
    }).catch(function () { /* 讀不到設定時沿用預設值，送出時仍由後端核價 */ });
  }
})();
