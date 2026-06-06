const assert = require('node:assert')
const gomoku = require('../utils/gomoku')

function stateWithStones(stones, turn = 'black', size = gomoku.BOARD_SIZE) {
  const state = gomoku.createInitialState(size)
  stones.forEach(([row, col, color]) => {
    state.board[row][col] = color
  })
  state.turn = turn
  state.moveNumber = stones.length
  return state
}

{
  const state = gomoku.createInitialState()
  const result = gomoku.placeStone(state, 7, 7)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.board[7][7], 'black')
  assert.strictEqual(result.state.turn, 'white')
  assert.strictEqual(result.state.moveNumber, 1)
}

{
  const state = gomoku.createInitialState()
  const first = gomoku.placeStone(state, 7, 7)
  const second = gomoku.placeStone(first.state, 7, 7)
  assert.strictEqual(second.ok, false)
  assert.strictEqual(second.error, '这里已经有棋子')
}

{
  const state = stateWithStones([
    [7, 3, 'black'],
    [7, 4, 'black'],
    [7, 5, 'black'],
    [7, 6, 'black']
  ])
  const result = gomoku.placeStone(state, 7, 7)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.gameOver, true)
  assert.strictEqual(result.state.winner, 'black')
  assert.strictEqual(result.state.winLine.length, 5)
}

{
  const state = stateWithStones([
    [2, 9, 'white'],
    [3, 9, 'white'],
    [4, 9, 'white'],
    [5, 9, 'white']
  ], 'white')
  const result = gomoku.placeStone(state, 6, 9)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.winner, 'white')
}

{
  const state = stateWithStones([
    [2, 2, 'black'],
    [3, 3, 'black'],
    [4, 4, 'black'],
    [5, 5, 'black']
  ])
  const result = gomoku.placeStone(state, 6, 6)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.winner, 'black')
}

{
  const state = stateWithStones([
    [6, 8, 'white'],
    [7, 7, 'white'],
    [8, 6, 'white'],
    [9, 5, 'white']
  ], 'white')
  const result = gomoku.placeStone(state, 10, 4)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.winner, 'white')
}

{
  const state = gomoku.createInitialState(3)
  state.board = [
    ['black', 'white', 'black'],
    ['white', 'black', 'white'],
    ['white', 'black', null]
  ]
  state.turn = 'white'
  state.moveNumber = 8

  const result = gomoku.placeStone(state, 2, 2)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.gameOver, true)
  assert.strictEqual(result.state.winner, null)
}

console.log('gomoku rules tests passed')
