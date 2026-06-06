const assert = require('node:assert')
const weiqi = require('../utils/weiqi')
const weiqiAi = require('../utils/weiqi-ai')

function customState(board, turn = 'black') {
  return {
    board,
    turn,
    captures: {
      black: 0,
      white: 0
    },
    moveNumber: 0,
    history: [weiqi.boardKey(board)],
    consecutivePasses: 0,
    gameOver: false,
    historyText: [],
    lastMove: null
  }
}

{
  const state = weiqi.createInitialState()
  ;['low', 'medium', 'high'].forEach(difficulty => {
    const move = weiqiAi.getAiMove(state, 'black', difficulty)
    assert.ok(move)
    assert.strictEqual(move.type, 'place')
    const result = weiqi.placeStone(state, move.row, move.col)
    assert.strictEqual(result.ok, true)
  })
}

{
  const board = weiqi.createEmptyBoard(5)
  board[0][1] = 'black'
  board[1][0] = 'black'
  board[1][1] = 'white'
  board[2][1] = 'black'
  const state = customState(board)
  const move = weiqiAi.getAiMove(state, 'black', 'high')

  assert.strictEqual(move.type, 'place')
  assert.deepStrictEqual({ row: move.row, col: move.col }, { row: 1, col: 2 })
}

console.log('weiqi ai tests passed')
