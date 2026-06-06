const assert = require('node:assert')
const weiqi = require('../utils/weiqi')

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

function board(size, stones = []) {
  const nextBoard = weiqi.createEmptyBoard(size)
  stones.forEach(([row, col, color]) => {
    nextBoard[row][col] = color
  })
  return nextBoard
}

{
  const state = weiqi.createInitialState()
  const result = weiqi.placeStone(state, 3, 3)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.board[3][3], 'black')
  assert.strictEqual(result.state.turn, 'white')
  assert.strictEqual(result.state.moveNumber, 1)
}

{
  const state = weiqi.createInitialState()
  const first = weiqi.placeStone(state, 3, 3)
  const second = weiqi.placeStone(first.state, 3, 3)
  assert.strictEqual(second.ok, false)
  assert.strictEqual(second.error, '这里已经有棋子')
}

{
  const state = customState(board(5, [
    [0, 1, 'black'],
    [1, 0, 'black'],
    [1, 1, 'white'],
    [2, 1, 'black']
  ]))
  const result = weiqi.placeStone(state, 1, 2)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.board[1][1], null)
  assert.strictEqual(result.state.captures.black, 1)
}

{
  const state = customState(board(5, [
    [0, 1, 'black'],
    [0, 2, 'black'],
    [1, 0, 'black'],
    [1, 1, 'white'],
    [1, 2, 'white'],
    [1, 3, 'black'],
    [2, 1, 'black']
  ]))
  const result = weiqi.placeStone(state, 2, 2)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.board[1][1], null)
  assert.strictEqual(result.state.board[1][2], null)
  assert.strictEqual(result.state.captures.black, 2)
}

{
  const state = customState(board(3, [
    [0, 1, 'white'],
    [1, 0, 'white'],
    [1, 2, 'white'],
    [2, 1, 'white']
  ]))
  const result = weiqi.placeStone(state, 1, 1)
  assert.strictEqual(result.ok, false)
  assert.strictEqual(result.error, '禁入点，不能自杀')
}

{
  const state = customState(board(5, [
    [0, 2, 'black'],
    [1, 1, 'black'],
    [1, 2, 'white'],
    [1, 3, 'black'],
    [2, 0, 'black'],
    [2, 1, 'white'],
    [2, 3, 'white'],
    [2, 4, 'black'],
    [3, 1, 'black'],
    [3, 2, 'white'],
    [3, 3, 'black'],
    [4, 2, 'black']
  ]))
  const result = weiqi.placeStone(state, 2, 2)
  assert.strictEqual(result.ok, true)
  assert.strictEqual(result.state.board[2][2], 'black')
  assert.strictEqual(result.state.captures.black, 4)
}

{
  const state = customState(board(4, [
    [0, 1, 'black'],
    [0, 2, 'white'],
    [1, 0, 'black'],
    [1, 1, 'white'],
    [1, 3, 'white'],
    [2, 1, 'black'],
    [2, 2, 'white']
  ]))
  const capture = weiqi.placeStone(state, 1, 2)
  assert.strictEqual(capture.ok, true)
  assert.strictEqual(capture.state.board[1][1], null)

  const recapture = weiqi.placeStone(capture.state, 1, 1)
  assert.strictEqual(recapture.ok, false)
  assert.strictEqual(recapture.error, '打劫禁手，不能立即回提')
}

{
  const state = weiqi.createInitialState()
  const firstPass = weiqi.passTurn(state)
  assert.strictEqual(firstPass.ok, true)
  assert.strictEqual(firstPass.state.gameOver, false)

  const secondPass = weiqi.passTurn(firstPass.state)
  assert.strictEqual(secondPass.ok, true)
  assert.strictEqual(secondPass.state.gameOver, true)
}

console.log('weiqi rules tests passed')
