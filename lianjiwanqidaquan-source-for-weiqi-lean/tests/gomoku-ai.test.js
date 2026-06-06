const assert = require('node:assert')
const gomoku = require('../utils/gomoku')
const gomokuAi = require('../utils/gomoku-ai')

function samePoint(point, row, col) {
  return point.row === row && point.col === col
}

function stateWithStones(stones, turn = 'black') {
  const state = gomoku.createInitialState()
  stones.forEach(([row, col, color]) => {
    state.board[row][col] = color
  })
  state.turn = turn
  state.moveNumber = stones.length
  return state
}

{
  const state = gomoku.createInitialState()
  const move = gomokuAi.getAiMove(state, 'black', 'high')
  assert.deepStrictEqual(move && { row: move.row, col: move.col }, { row: 7, col: 7 })
}

{
  const state = stateWithStones([
    [7, 3, 'black'],
    [7, 4, 'black'],
    [7, 5, 'black'],
    [7, 6, 'black']
  ])
  const move = gomokuAi.getAiMove(state, 'black', 'high')
  assert.strictEqual(samePoint(move, 7, 2) || samePoint(move, 7, 7), true)
}

{
  const state = stateWithStones([
    [7, 3, 'white'],
    [7, 4, 'white'],
    [7, 5, 'white'],
    [7, 6, 'white'],
    [5, 5, 'black']
  ])
  const move = gomokuAi.getAiMove(state, 'black', 'high')
  assert.strictEqual(samePoint(move, 7, 2) || samePoint(move, 7, 7), true)
}

{
  const state = gomoku.createInitialState()
  const afterBlack = gomoku.placeStone(state, 7, 7).state
  const move = gomokuAi.getAiMove(afterBlack, 'white', 'medium')
  assert.ok(move)
  assert.strictEqual(gomoku.placeStone({ ...afterBlack, turn: 'white' }, move.row, move.col).ok, true)
}

console.log('gomoku ai tests passed')
