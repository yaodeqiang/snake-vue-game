<template>
  <section class="snake-game" aria-labelledby="snake-game-title">
    <header class="snake-game__header">
      <div class="snake-game__heading">
        <h1 id="snake-game-title" class="snake-game__title">霓虹贪吃蛇</h1>
        <p class="snake-game__status" :class="statusClass">{{ statusLabel }}</p>
      </div>
      <div class="snake-game__controls">
        <button
          type="button"
          class="snake-game__control-btn snake-game__control-btn--primary"
          @click="startGame"
        >
          {{ primaryActionLabel }}
        </button>
        <button
          type="button"
          class="snake-game__control-btn"
          :disabled="!canPause"
          @click="togglePause"
        >
          {{ pauseButtonLabel }}
        </button>
      </div>
      <dl class="snake-game__metrics">
        <div>
          <dt>得分</dt>
          <dd>{{ score }}</dd>
        </div>
        <div>
          <dt>长度</dt>
          <dd>{{ snakeLength }}</dd>
        </div>
        <div>
          <dt>速度</dt>
          <dd>Lv {{ speedLevel }}</dd>
        </div>
      </dl>
    </header>

    <div class="snake-game__stage" aria-live="polite">
      <GameBoard
        :board-size="boardSize"
        :snake="snake"
        :food="food"
        :game-state="gameState"
      />
      <transition name="snake-overlay">
        <div
          v-if="showOverlay"
          class="snake-game__overlay"
          role="alert"
          :aria-live="gameState === 'idle' ? 'polite' : 'assertive'"
        >
          <h2 class="snake-game__overlay-title">{{ overlayTitle }}</h2>
          <p v-if="overlaySubtitle" class="snake-game__overlay-subtitle">
            {{ overlaySubtitle }}
          </p>
          <button
            type="button"
            class="snake-game__primary-btn"
            @click="startGame"
          >
            {{ overlayActionLabel }}
          </button>
        </div>
      </transition>
    </div>

    <footer class="snake-game__hints" aria-label="控制提示">
      <p><span>方向键</span> 或 <span>WASD</span> 控制移动</p>
      <p><span>空格</span> 暂停/继续 · <span>Enter</span> 或 <span>R</span> 重新开局</p>
    </footer>
  </section>
</template>

<script setup>
import { computed } from 'vue';
import GameBoard from './GameBoard.vue';
import { useSnakeGame } from '../composables/useSnakeGame';

const {
  boardSize,
  snake,
  snakeLength,
  food,
  score,
  speedLevel,
  gameState,
  statusLabel,
  overlayTitle,
  overlaySubtitle,
  startGame,
  togglePause,
  isRunning,
  isPaused
} = useSnakeGame();

const showOverlay = computed(() => ['idle', 'over', 'victory'].includes(gameState.value));
const overlayActionLabel = computed(() => (gameState.value === 'idle' ? '开始游戏' : '重新开始'));
const pauseButtonLabel = computed(() => (isPaused.value ? '继续游戏' : '暂停游戏'));
const primaryActionLabel = computed(() => (gameState.value === 'running' ? '重新开始' : '开始游戏'));
const canPause = computed(() => ['running', 'paused'].includes(gameState.value));
const statusClass = computed(() => ({
  'snake-game__status--running': isRunning.value,
  'snake-game__status--paused': isPaused.value,
  'snake-game__status--ended': ['over', 'victory'].includes(gameState.value)
}));
</script>

<style src="./SnakeGame.scss" lang="scss" scoped></style>
