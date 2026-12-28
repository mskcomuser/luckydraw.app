
// ============================
// Lucky Draw
// ============================

// 抽選番号の設定
const MIN_NUMBER = 1;
const MAX_NUMBER = 723;
const DURATION = 6000;

// 抽選から除外する番号
const EXCLUDED_RANGES = [
  106,116,125,126,128,129,
  201,204,205,208,211,212,219,220,221,223,
  304,305,307,309,321,323,325,342,343,
  410,419,421,423,428,430,432,433,
  505,506,511,526,528,529,535,536,537,
  605,613,619,626,
  701,702,704,707,712,715,719,720,721,722,
  { start: 8, end :101},
  { start: 136, end: 200 },
  { start: 237, end: 300 },
  { start: 346, end: 400 },
  { start: 443, end: 500 },
  { start: 541, end: 600 },
  { start: 639, end: 700 }
];

// ============================
// HTMLの要素を取得
// ============================

const numberDisplay = document.getElementById("number");
const drawButton = document.getElementById("drawButton");
const resetButton = document.getElementById("resetButton");
const message = document.getElementById("message");
const historyDisplay = document.getElementById("history");

const drumSound = document.getElementById("drumSound");

// ============================
// 当選履歴を保存
// ============================

let history = JSON.parse(
  localStorage.getItem("lotteryHistory") || "[]"
);

let usedNumbers = JSON.parse(
  localStorage.getItem("usedNumbers") || "[]"
);

let isDrawing = false;

// ============================
// 除外番号の判定
// ============================

function isExcludedNumber(number) {

  return EXCLUDED_RANGES.some(item => {

    if (typeof item === "number") {
      return number === item;
    }

    return number >= item.start && number <= item.end;

  });

}

// ============================
// 抽選可能な番号を取得
// ============================

function getAvailableNumbers() {

  const availableNumbers = [];

  for (let i = MIN_NUMBER; i <= MAX_NUMBER; i++) {

    if (
      !usedNumbers.includes(i) &&
      !isExcludedNumber(i)
    ) {
      availableNumbers.push(i);
    }

  }

  return availableNumbers;

}

// 初期表示
updateScreen();

// ============================
// 画面更新
// ============================

function updateScreen() {

  if (history.length === 0) {

    historyDisplay.textContent = "まだ当選者はいません";

  } else {

    historyDisplay.innerHTML = "";

    history.forEach((item) => {

      const div = document.createElement("div");

      div.className = "history-item";
      div.textContent = item.number;

      historyDisplay.appendChild(div);

    });

  }

}

// ============================
// 抽選スタート
// ============================

drawButton.addEventListener("click", startLottery);

async function startLottery() {

  if (isDrawing) return;

  const availableNumbers = getAvailableNumbers();

  if (availableNumbers.length === 0) {

    message.textContent = "すべての抽選が終了しました！";
    return;

  }

  isDrawing = true;
  drawButton.disabled = true;
  resetButton.disabled = true;

  numberDisplay.classList.remove("winner");
  message.textContent = "抽選中...";

  // 当選番号を先に決めておく
  const winner = availableNumbers[
    Math.floor(Math.random() * availableNumbers.length)
  ];

  // ドラムロールとシンバルを再生
  drumSound.currentTime = 0;

  try {

    await drumSound.play();

  } catch (error) {

    console.log("音声を再生できませんでした", error);

  }

  const startTime = Date.now();

  function spin() {

    const elapsed = Date.now() - startTime;
    const progress = Math.min(elapsed / DURATION, 1);

    if (progress >= 1) {

      finishLottery(winner);
      return;

    }

    // 抽選中の数字をランダムに表示
    const randomNumber =
      Math.floor(Math.random() * availableNumbers.length);

    numberDisplay.textContent =
      availableNumbers[randomNumber];

    // 徐々に減速する
    const interval = 40 + progress * progress * 500;

    setTimeout(
      spin,
      Math.min(interval, DURATION - elapsed)
    );

  }

  spin();

}

// ============================
// 当選確定
// ============================

function finishLottery(winner) {

  // 当選番号を表示
  numberDisplay.textContent = winner;

  numberDisplay.classList.remove("winner");
  void numberDisplay.offsetWidth;
  numberDisplay.classList.add("winner");

  // 当選番号を記録
  usedNumbers.push(winner);

  history.push({
    number: winner,
    date: new Date().toLocaleString("ja-JP")
  });

  // ブラウザに保存
  localStorage.setItem(
    "usedNumbers",
    JSON.stringify(usedNumbers)
  );

  localStorage.setItem(
    "lotteryHistory",
    JSON.stringify(history)
  );

  message.textContent = "🎉 当選番号は " + winner + " です！";

  // 画面を更新
  updateScreen();

  // 抽選終了判定
  if (getAvailableNumbers().length === 0) {
    message.textContent += " 全抽選終了！";
  }

  isDrawing = false;

  // 音声がまだ流れている間はボタンを無効にする
  // 音声が終わったら再び操作できる
  if (drumSound.paused || drumSound.ended) {
    drawButton.disabled = false;
    resetButton.disabled = false;
  }

}

// 音声が最後まで再生されたらボタンを有効にする
drumSound.addEventListener("ended", function() {

  if (!isDrawing) {
    drawButton.disabled = false;
    resetButton.disabled = false;
  }

});

// ============================
// リセット
// ============================

resetButton.addEventListener("click", function() {

  if (isDrawing) return;

  const confirmReset = confirm(
    "当選履歴と抽選済み番号をすべてリセットしますか？"
  );

  if (!confirmReset) return;

  usedNumbers = [];
  history = [];

  localStorage.removeItem("usedNumbers");
  localStorage.removeItem("lotteryHistory");

  numberDisplay.textContent = "---";
  message.textContent = "抽選を開始してください";

  numberDisplay.classList.remove("winner");

  updateScreen();

});
