// Apps Script 網頁應用程式網址（試算表 → 擴充功能 → Apps Script → 部署 → 網頁應用程式）
// 重新部署成「新版本」時網址不變；若建立「新的部署作業」才需要改這裡。
var GAS_URL = "https://script.google.com/macros/s/AKfycbwe2Ry8CAndB2YLd7BKtxVseTfu1xqKiBeuGVB9816RChNDM7kKwizWnFOndzMI15_EKA/exec";

// 價格、早鳥截止日、名額、匯款帳號都在試算表的「設定」工作表修改。
// 下面只是連線完成前先顯示的預設值。
var DEFAULT_CONFIG = {
  open: true,
  originalPrice: 25000,
  earlyPrice: 23000,
  isEarlyBird: true,
  earlyBirdEnd: "2027-01-05",
  price: 23000,
  plan: "早鳥價",
  capacity: 0,
  remaining: null,
  time: "",
  place: "MIXCIN 雙星館（台北市中正區忠孝西路一段21號2樓）",
  bank: null,
  terms: [
    "1/11（一）前取消：全額退費。",
    "1/12（二）至 1/18（一）取消：退還 50% 費用。",
    "1/19（二）起取消：恕不退費。"
  ],
  line: "https://line.me/R/ti/p/@236umdje"
};
