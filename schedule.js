// 課程表內容：網站與課程表圖片共用這份資料
var SCHEDULE_DAYS = ["1/25（一）", "1/26（二）", "1/27（三）", "1/28（四）", "1/29（五）", "1/30（六）"];
var SCHEDULE_FINALE = [
  { title: "錄音", time: "13:00–22:00" },
  { title: "MV 拍攝", time: "" }
];
var SCHEDULE = [
  {
    name: "唱跳組",
    rows: [
      { time: "13:00–14:50", cells: ["單曲舞蹈教學", "單曲舞蹈訓練", "單曲舞蹈訓練", "單曲舞蹈總複習"] },
      { time: "14:50–15:00", rest: true },
      { time: "15:00–16:50", cells: ["歌唱訓練分配", "小組歌唱訓練", "歌唱訓練", "歌唱訓練複習"] },
      { time: "16:50–17:00", rest: true },
      { time: "17:00–18:00", cells: ["舞台魅力整合訓練", "舞台魅力整合訓練", "舞台魅力整合訓練", "舞台魅力整合訓練"] }
    ]
  },
  {
    name: "饒舌組",
    rows: [
      { time: "13:00–14:00", cells: ["基礎發聲訓練", "發聲＋咬字訓練", "發聲＋咬字訓練", "肢體演出訓練"] },
      { time: "14:00–14:10", rest: true },
      { time: "14:10–15:10", cells: ["咬字訓練", "單曲歌詞分配", "表演肢體訓練", "歌唱訓練"] },
      { time: "15:10–15:20", rest: true },
      { time: "15:20–16:20", cells: ["歌詞創作培養", "小組訓練", "小組訓練", "小組總複習"] },
      { time: "16:20–16:30", rest: true },
      { time: "16:30–18:00", cells: ["Freestyle 旋律訓練", "團體訓練", "表演編排", "團體總複習"] }
    ]
  }
];

/** 產生一組的課程表：每天一張卡片 */
function buildSchedule(group) {
  var el = function (tag, text, cls) {
    var n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  var list = el("ol", null, "sched-cards");
  list.setAttribute("aria-label", group.name + "課程表");
  SCHEDULE_DAYS.forEach(function (d, i) {
    var finale = i >= 4 ? SCHEDULE_FINALE[i - 4] : null;
    var card = el("li", null, "day" + (finale ? " finale f" + (i - 3) : ""));
    var head = el("div", null, "day-head");
    head.append(el("b", "DAY " + (i + 1)), el("span", d));
    card.append(head);
    var body = el("div", null, "day-body");
    if (finale) {
      body.append(el("strong", finale.title));
      if (finale.time) body.append(el("span", finale.time, "time"));
    } else {
      group.rows.forEach(function (r) {
        if (r.rest) { body.append(el("i", "休息", "rest")); return; }
        var s = el("p", null, "session");
        s.append(el("span", r.time, "time"), el("strong", r.cells[i]));
        body.append(s);
      });
    }
    card.append(body);
    list.append(card);
  });
  return list;
}
