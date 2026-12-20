'use strict';
// 直接执行页面中的游戏逻辑，替换音效、界面和定时器。
const test = require('node:test');
const assert = require('node:assert/strict');
const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'index.html'), 'utf8');
const core = html.slice(html.indexOf('/* ===== CORE-START'), html.indexOf('/* ===== CORE-END'));
const game = html.slice(html.indexOf('let status ='), html.indexOf('function finishGame()'));

function play(scenario) {
  new Function('assert', `
    ${core}
    let dirty, difficulty, next;
    const els = {}, CLEAR_DELAY_MS = 0;
    const noop = () => {};
    const playTone = noop, playClear = noop, unlockAudio = noop, celebrate = noop, clearEffects = noop;
    const updateStats = noop, syncOverlay = noop, syncDifficultyUI = noop, savePrefs = noop;
    const floatAt = noop, showToast = noop, updateTimeUI = noop, prefersReducedMotion = () => true;
    const clearTimeout = noop, setTimeout = fn => { next = fn; };
    ${game}
    startNewGame('easy'); beginRun();
    ${scenario}
  `)(assert);
}

test('换题后本关不计一气呵成，下一关恢复正常', () => {
  play(`
    run.combo = 2;
    skipLevel();
    assert.equal(run.combo, 0);
    const time = run.timeLeft;
    win();
    assert.equal(run.flawless, 0);
    assert.equal(run.combo, 0);
    assert.equal(run.timeLeft, time + run.config.gain);
    next(); win();
    assert.equal(run.flawless, 1);
    assert.equal(run.combo, 1);
  `);
});

for (const action of ['undo()', 'resetLevel()', 'setPaused(true)']) {
  test(`拖动中执行 ${action} 不残留笔迹或继续响应旧指针`, () => {
    play(`
      startAt(0);
      dragging = true; activePointer = 3; partial = { x: 100, y: 200 };
      boardRect = { left: 0, top: 0, width: BOARD, height: BOARD };
      ${action};
      onPointerMove({ pointerId: 3, clientX: 100, clientY: 200 });
      assert.equal(partial, null);
      assert.equal(activePointer, null);
      assert.equal(dragging, false);
    `);
  });
}
