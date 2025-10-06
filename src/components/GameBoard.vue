<template>
  <div
    class="game-board"
    role="grid"
    :style="gridStyle"
    aria-label="贪吃蛇棋盘"
  >
    <div
      v-for="cell in cells"
      :key="cell.key"
      class="game-board__cell"
      :class="cellClass(cell)"
      role="gridcell"
      :aria-label="cell.aria"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  boardSize: {
    type: Number,
    required: true
  },
  snake: {
    type: Array,
    required: true
  },
  food: {
    type: Object,
    default: null
  },
  gameState: {
    type: String,
    required: true
  }
});

const headKey = computed(() => {
  if (!props.snake.length) {
    return '';
  }
  const head = props.snake[0];
  return `${head.x}:${head.y}`;
});

const snakeKeys = computed(() => new Set(props.snake.map((segment) => `${segment.x}:${segment.y}`)));

const foodKey = computed(() => {
  if (!props.food) {
    return '';
  }
  return `${props.food.x}:${props.food.y}`;
});

const cells = computed(() => {
  const result = [];
  for (let y = 0; y < props.boardSize; y += 1) {
    for (let x = 0; x < props.boardSize; x += 1) {
      const key = `${x}:${y}`;
      result.push({
        key,
        x,
        y,
        aria: snakeKeys.value.has(key)
          ? (key === headKey.value ? '蛇头' : '蛇身')
          : key === foodKey.value
            ? '食物'
            : '空白'
      });
    }
  }
  return result;
});

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${props.boardSize}, 1fr)`,
  gridTemplateRows: `repeat(${props.boardSize}, 1fr)`
}));

function cellClass(cell) {
  return {
    'game-board__cell--snake': snakeKeys.value.has(cell.key),
    'game-board__cell--head': cell.key === headKey.value,
    'game-board__cell--food': cell.key === foodKey.value,
    'game-board__cell--paused': props.gameState === 'paused'
  };
}
</script>

<style src="./GameBoard.scss" lang="scss" scoped></style>
