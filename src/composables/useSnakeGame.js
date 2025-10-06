import { ref, computed, watch, onMounted, onBeforeUnmount } from "vue";

const BOARD_SIZE = 20;
const INITIAL_LENGTH = 4;
const BASE_INTERVAL = 180;
const MIN_INTERVAL = 80;
const FOODS_PER_SPEEDUP = 3;
const WIN_SCORE_BONUS = 100;

const directionVectors = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 }
};

const oppositeDirections = {
  up: "down",
  down: "up",
  left: "right",
  right: "left"
};

function createInitialSnake() {
  const startX = Math.floor(BOARD_SIZE / 2);
  const startY = Math.floor(BOARD_SIZE / 2);
  return Array.from({ length: INITIAL_LENGTH }, (_, index) => ({
    x: startX - index,
    y: startY
  }));
}

function cellKey(position) {
  return `${position.x}:${position.y}`;
}

function isOutOfBounds(position, size) {
  return (
    position.x < 0 ||
    position.y < 0 ||
    position.x >= size ||
    position.y >= size
  );
}

function pickRandomCell(size, excludedKeys) {
  const freeCells = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const key = `${x}:${y}`;
      if (!excludedKeys.has(key)) {
        freeCells.push({ x, y });
      }
    }
  }
  if (!freeCells.length) {
    return null;
  }
  const index = Math.floor(Math.random() * freeCells.length);
  return freeCells[index];
}

export function useSnakeGame() {
  const boardSize = ref(BOARD_SIZE);
  const snake = ref(createInitialSnake());
  const direction = ref("right");
  const directionQueue = ref([]);
  const food = ref(pickRandomCell(boardSize.value, new Set(snake.value.map(cellKey))));
  const score = ref(0);
  const foodsEaten = ref(0);
  const speedLevel = ref(1);
  const gameState = ref("idle"); // idle | running | paused | over | victory
  const intervalMs = ref(BASE_INTERVAL);
  const tickTimer = ref(null);

  const snakeLength = computed(() => snake.value.length);
  const snakeSet = computed(() => new Set(snake.value.map(cellKey)));
  const isRunning = computed(() => gameState.value === "running");
  const isPaused = computed(() => gameState.value === "paused");
  const statusLabel = computed(() => {
    switch (gameState.value) {
      case "running":
        return "进行中";
      case "paused":
        return "已暂停";
      case "victory":
        return "胜利";
      case "over":
        return "游戏结束";
      default:
        return "准备中";
    }
  });

  const overlayTitle = computed(() => {
    if (gameState.value === "over") {
      return "游戏结束";
    }
    if (gameState.value === "victory") {
      return "你赢了";
    }
    if (gameState.value === "running") {
      return "";
    }
    return "霓虹贪吃蛇";
  });

  const overlaySubtitle = computed(() => {
    if (gameState.value === "over") {
      return `最终得分：${score.value}`;
    }
    if (gameState.value === "victory") {
      return `胜利加成！得分：${score.value}`;
    }
    if (gameState.value === "idle") {
      return "按 Enter 或点击“开始游戏”开局，使用方向键控制移动。";
    }
    return "";
  });

  function clearTick() {
    if (tickTimer.value) {
      window.clearTimeout(tickTimer.value);
      tickTimer.value = null;
    }
  }

  function scheduleTick() {
    clearTick();
    tickTimer.value = window.setTimeout(runTick, intervalMs.value);
  }

  function resetGameState() {
    snake.value = createInitialSnake();
    direction.value = "right";
    directionQueue.value = [];
    score.value = 0;
    foodsEaten.value = 0;
    speedLevel.value = 1;
    intervalMs.value = BASE_INTERVAL;
    const occupied = new Set(snake.value.map(cellKey));
    food.value = pickRandomCell(boardSize.value, occupied);
  }

  function resolveCompletion(isVictory) {
    clearTick();
    gameState.value = isVictory ? "victory" : "over";
    if (isVictory) {
      score.value += WIN_SCORE_BONUS;
    }
  }

  function spawnFood(currentSnake) {
    const occupied = new Set(currentSnake.map(cellKey));
    const nextFood = pickRandomCell(boardSize.value, occupied);
    food.value = nextFood;
    return nextFood;
  }

  function applySpeedRamp() {
    const nextInterval = Math.max(
      BASE_INTERVAL - speedLevel.value * 12,
      MIN_INTERVAL
    );
    intervalMs.value = nextInterval;
    if (isRunning.value) {
      scheduleTick();
    }
  }

  function runTick() {
    if (gameState.value !== "running") {
      return;
    }

    const queued = directionQueue.value.shift();
    if (queued && queued !== direction.value) {
      direction.value = queued;
    }

    const vector = directionVectors[direction.value];
    const head = snake.value[0];
    const nextHead = {
      x: head.x + vector.x,
      y: head.y + vector.y
    };

    if (isOutOfBounds(nextHead, boardSize.value)) {
      resolveCompletion(false);
      return;
    }

    const grows = food.value && nextHead.x === food.value.x && nextHead.y === food.value.y;
    const collisionBody = grows ? snake.value : snake.value.slice(0, -1);
    const hitSelf = collisionBody.some((segment) => segment.x === nextHead.x && segment.y === nextHead.y);

    if (hitSelf) {
      resolveCompletion(false);
      return;
    }

    const newSnake = [nextHead, ...snake.value];
    if (!grows) {
      newSnake.pop();
    } else {
      score.value += 10;
      foodsEaten.value += 1;
      if (foodsEaten.value % FOODS_PER_SPEEDUP === 0) {
        speedLevel.value += 1;
        applySpeedRamp();
      }
      const nextFood = spawnFood(newSnake);
      if (!nextFood) {
        resolveCompletion(true);
        return;
      }
    }

    snake.value = newSnake;

    if (gameState.value === "running") {
      scheduleTick();
    }
  }

  function startGame() {
    resetGameState();
    gameState.value = "running";
    scheduleTick();
  }

  function pauseGame() {
    if (!isRunning.value) {
      return;
    }
    gameState.value = "paused";
    clearTick();
  }

  function resumeGame() {
    if (!isPaused.value) {
      return;
    }
    gameState.value = "running";
    scheduleTick();
  }

  function togglePause() {
    if (gameState.value === "running") {
      pauseGame();
    } else if (gameState.value === "paused") {
      resumeGame();
    }
  }

  function handleDirectionInput(nextDirection) {
    if (!directionVectors[nextDirection]) {
      return;
    }

    if (gameState.value === "idle") {
      startGame();
    }

    if (gameState.value === "over" || gameState.value === "victory") {
      startGame();
    }

    const lastDirection = directionQueue.value.length
      ? directionQueue.value[directionQueue.value.length - 1]
      : direction.value;

    if (
      lastDirection === nextDirection ||
      oppositeDirections[lastDirection] === nextDirection
    ) {
      return;
    }

    if (directionQueue.value.length < 2) {
      directionQueue.value.push(nextDirection);
    }
  }

  function handleKeydown(event) {
    const key = event.key.toLowerCase();
    const mapping = {
      arrowup: "up",
      w: "up",
      arrowdown: "down",
      s: "down",
      arrowleft: "left",
      a: "left",
      arrowright: "right",
      d: "right"
    };

    if (mapping[key]) {
      event.preventDefault();
      handleDirectionInput(mapping[key]);
      return;
    }

    if (key === " " || key === "spacebar") {
      event.preventDefault();
      if (gameState.value === "idle" || gameState.value === "over" || gameState.value === "victory") {
        startGame();
      } else {
        togglePause();
      }
      return;
    }

    if (key === "enter" || key === "r") {
      event.preventDefault();
      startGame();
    }
  }
  onMounted(() => {
    window.addEventListener("keydown", handleKeydown, { passive: false });
  });

  onBeforeUnmount(() => {
    window.removeEventListener("keydown", handleKeydown);
    clearTick();
  });

  watch(intervalMs, (newValue, oldValue) => {
    if (gameState.value === "running" && newValue !== oldValue) {
      scheduleTick();
    }
  });

  return {
    boardSize,
    snake,
    snakeSet,
    snakeLength,
    food,
    score,
    speedLevel,
    gameState,
    statusLabel,
    overlayTitle,
    overlaySubtitle,
    startGame,
    pauseGame,
    resumeGame,
    togglePause,
    handleDirectionInput,
    isRunning,
    isPaused
  };
}





