const WORD_LENGTH = 5;
const MAX_ATTEMPTS = 6;
const ANSWER_WORDS = Array.isArray(window.WORDLE_ANSWER_WORDS)
  ? window.WORDLE_ANSWER_WORDS
  : [];
const VALID_GUESSES = new Set(
  Array.isArray(window.WORDLE_VALID_GUESSES) ? window.WORDLE_VALID_GUESSES : []
);

const board = document.getElementById("board");
const status = document.getElementById("status");
const restartButton = document.getElementById("restartButton");

let answer = "";
let currentRow = 0;
let locked = false;
let tiles = [];

function pickAnswer() {
  const index = Math.floor(Math.random() * ANSWER_WORDS.length);
  return ANSWER_WORDS[index];
}

function setStatus(message) {
  status.textContent = message;
}

function shakeCurrentRow() {
  const rowTiles = tiles[currentRow];
  if (!rowTiles) {
    return;
  }

  rowTiles.forEach((tile) => {
    tile.classList.remove("shake");
    void tile.offsetWidth;
    tile.classList.add("shake");
  });
}

function createBoard() {
  board.innerHTML = "";
  tiles = [];

  for (let row = 0; row < MAX_ATTEMPTS; row += 1) {
    const rowTiles = [];

    for (let col = 0; col < WORD_LENGTH; col += 1) {
      const input = document.createElement("input");
      input.className = "tile";
      input.type = "text";
      input.maxLength = 1;
      input.autocomplete = "off";
      input.spellcheck = false;
      input.dataset.row = String(row);
      input.dataset.col = String(col);
      input.setAttribute("aria-label", `第 ${row + 1} 行，第 ${col + 1} 个字母`);

      input.addEventListener("input", handleInput);
      input.addEventListener("keydown", handleKeyDown);

      if (row !== 0) {
        input.disabled = true;
      }

      board.appendChild(input);
      rowTiles.push(input);
    }

    tiles.push(rowTiles);
  }
}

function focusTile(row, col) {
  const nextTile = tiles[row]?.[col];
  if (!nextTile || nextTile.disabled) {
    return;
  }
  nextTile.focus();
  nextTile.select();
}

function handleInput(event) {
  const input = event.target;
  const row = Number(input.dataset.row);
  const col = Number(input.dataset.col);
  const value = input.value.replace(/[^a-zA-Z]/g, "").slice(-1).toUpperCase();

  input.value = value;
  input.classList.toggle("filled", value.length === 1);

  if (locked || row !== currentRow) {
    return;
  }

  if (value && col < WORD_LENGTH - 1) {
    focusTile(row, col + 1);
  }
}

function handleKeyDown(event) {
  const input = event.target;
  const row = Number(input.dataset.row);
  const col = Number(input.dataset.col);

  if (locked || row !== currentRow) {
    event.preventDefault();
    return;
  }

  if (event.key === "Backspace" && !input.value && col > 0) {
    focusTile(row, col - 1);
    return;
  }

  if (event.key === "ArrowLeft" && col > 0) {
    event.preventDefault();
    focusTile(row, col - 1);
    return;
  }

  if (event.key === "ArrowRight" && col < WORD_LENGTH - 1) {
    event.preventDefault();
    focusTile(row, col + 1);
    return;
  }

  if (event.key === "Enter") {
    event.preventDefault();
    submitGuess();
  }
}

function getCurrentGuess() {
  return tiles[currentRow].map((tile) => tile.value.toLowerCase()).join("");
}

function evaluateGuess(guess, target) {
  const result = Array(WORD_LENGTH).fill("absent");
  const remaining = target.split("");

  for (let i = 0; i < WORD_LENGTH; i += 1) {
    if (guess[i] === target[i]) {
      result[i] = "correct";
      remaining[i] = null;
    }
  }

  for (let i = 0; i < WORD_LENGTH; i += 1) {
    if (result[i] === "correct") {
      continue;
    }

    const matchIndex = remaining.indexOf(guess[i]);
    if (matchIndex !== -1) {
      result[i] = "present";
      remaining[matchIndex] = null;
    }
  }

  return result;
}

function revealRow(result) {
  tiles[currentRow].forEach((tile, index) => {
    tile.classList.add(result[index], "locked");
    tile.disabled = true;
  });
}

function unlockNextRow() {
  const nextRow = tiles[currentRow];
  if (!nextRow) {
    return;
  }

  nextRow.forEach((tile) => {
    tile.disabled = false;
  });

  focusTile(currentRow, 0);
}

function finishGame(message) {
  locked = true;
  setStatus(message);

  tiles.flat().forEach((tile) => {
    tile.disabled = true;
  });
}

function submitGuess() {
  if (locked) {
    return;
  }

  const guess = getCurrentGuess();
  if (guess.length !== WORD_LENGTH) {
    setStatus("请先输入完整的 5 个字母单词。");
    shakeCurrentRow();
    return;
  }

  if (!VALID_GUESSES.has(guess)) {
    setStatus("这个 5 字母组合不是词表中的有效英文单词，请重新输入。");
    shakeCurrentRow();
    return;
  }

  const result = evaluateGuess(guess, answer);
  revealRow(result);

  if (guess === answer) {
    finishGame(`恭喜你猜中了！答案是 ${answer.toUpperCase()}。点击“再来一局”继续玩。`);
    return;
  }

  currentRow += 1;

  if (currentRow >= MAX_ATTEMPTS) {
    finishGame(`6 次机会已用完，正确答案是 ${answer.toUpperCase()}。点击“再来一局”开始新游戏。`);
    return;
  }

  setStatus(`第 ${currentRow + 1} 次尝试，继续加油。按 Enter 提交猜测。`);
  unlockNextRow();
}

function resetGame() {
  if (ANSWER_WORDS.length === 0 || VALID_GUESSES.size === 0) {
    locked = true;
    setStatus("词库加载失败，请刷新页面后重试。");
    return;
  }

  answer = pickAnswer();
  currentRow = 0;
  locked = false;
  createBoard();
  setStatus("新的一局开始了。输入 5 个字母，按 Enter 提交。");
  focusTile(0, 0);
}

restartButton.addEventListener("click", resetGame);

resetGame();
