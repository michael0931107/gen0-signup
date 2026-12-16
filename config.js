// Apps Script 網頁應用程式網址（試算表 → 擴充功能 → Apps Script → 部署 → 網頁應用程式）
// 重新部署成「新版本」時網址不變；若建立「新的部署作業」才需要改這裡。
var GAS_URL = "";

// 價格、早鳥截止日、名額、匯款帳號都在試算表的「設定」工作表修改。
// 下面只是連線完成前先顯示的預設值。
var DEFAULT_CONFIG = {
  open: true,
  originalPrice: 25000,
  earlyPrice: 23000,
  isEarlyBird: true,
  earlyBirdEnd: "",
  price: 23000,
  plan: "早鳥價",
  capacity: 0,
  remaining: null,
  time: "",
  place: "",
  bank: null,
  terms: [],
  line: "https://line.me/R/ti/p/@236umdje"
};
