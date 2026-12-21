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

/** 產生一組的課程表：桌面用表格，手機用逐日清單（CSS 決定顯示哪一種） */
function buildSchedule(group) {
  var el = function (tag, text, cls) {
    var n = document.createElement(tag);
    if (text != null) n.textContent = text;
    if (cls) n.className = cls;
    return n;
  };
  var wrap = el("div", null, "sched-group");

  var table = el("table", null, "sched-table");
  table.append(el("caption", group.name + "課程表"));
  var head = el("tr");
  head.append(el("th", "時間"));
  SCHEDULE_DAYS.forEach(function (d, i) {
    var th = el("th");
    th.scope = "col";
    th.append(el("b", "Day " + (i + 1)), el("span", d));
    head.append(th);
  });
  var thead = el("thead");
  thead.append(head);
  var tbody = el("tbody");
  group.rows.forEach(function (r, ri) {
    var tr = el("tr", null, r.rest ? "rest" : "");
    var t = el("th", r.time);
    t.scope = "row";
    tr.append(t);
    if (r.rest) {
      var td = el("td", "休息");
      td.colSpan = 4;
      tr.append(td);
    } else {
      r.cells.forEach(function (c) { tr.append(el("td", c)); });
    }
    if (ri === 0) {
      SCHEDULE_FINALE.forEach(function (f) {
        var cell = el("td", null, "finale");
        cell.rowSpan = group.rows.length;
        cell.append(el("b", f.title));
        if (f.time) cell.append(el("span", f.time));
        tr.append(cell);
      });
    }
    tbody.append(tr);
  });
  table.append(thead, tbody);
  wrap.append(table);

  var list = el("ol", null, "sched-days");
  SCHEDULE_DAYS.forEach(function (d, i) {
    var li = el("li");
    li.append(el("h4", "Day " + (i + 1) + "　" + d));
    var dl = el("dl");
    if (i < 4) {
      group.rows.forEach(function (r) {
        if (r.rest) return;
        dl.append(el("dt", r.time), el("dd", r.cells[i]));
      });
    } else {
      var f = SCHEDULE_FINALE[i - 4];
      dl.append(el("dt", f.time), el("dd", f.title));
    }
    li.append(dl);
    list.append(li);
  });
  wrap.append(list);
  return wrap;
}
