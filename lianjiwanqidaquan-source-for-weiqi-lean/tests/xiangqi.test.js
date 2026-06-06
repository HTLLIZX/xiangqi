const assert = require('node:assert')
const xiangqi = require('../utils/xiangqi')

function hasMove(moves, row, col) {
  return moves.some(move => move.row === row && move.col === col)
}

{
  const board = xiangqi.createInitialBoard()
  assert.strictEqual(board[9][4].type, 'general')
  assert.strictEqual(board[0][4].color, 'black')
  assert.strictEqual(board[6][0].type, 'soldier')
}

{
  const board = xiangqi.createInitialBoard()
  const redSoldierMoves = xiangqi.getLegalMoves(board, 6, 0)
  assert.deepStrictEqual(redSoldierMoves, [{ row: 5, col: 0 }])
}

{
  const board = xiangqi.createInitialBoard()
  const redHorseMoves = xiangqi.getLegalMoves(board, 9, 1)
  assert.strictEqual(hasMove(redHorseMoves, 7, 0), true)
  assert.strictEqual(hasMove(redHorseMoves, 7, 2), true)

  board[8][1] = { color: 'red', type: 'soldier' }
  const blockedHorseMoves = xiangqi.getLegalMoves(board, 9, 1)
  assert.strictEqual(hasMove(blockedHorseMoves, 7, 0), false)
  assert.strictEqual(hasMove(blockedHorseMoves, 7, 2), false)
}

{
  const board = xiangqi.createInitialBoard()
  const cannonMoves = xiangqi.getLegalMoves(board, 7, 1)
  assert.strictEqual(hasMove(cannonMoves, 0, 1), true)
  assert.strictEqual(hasMove(cannonMoves, 3, 1), true)
  assert.strictEqual(hasMove(cannonMoves, 2, 1), false)
}

{
  const board = Array.from({ length: xiangqi.ROWS }, () => Array(xiangqi.COLS).fill(null))
  board[9][4] = { color: 'red', type: 'general' }
  board[0][4] = { color: 'black', type: 'general' }

  assert.strictEqual(xiangqi.isInCheck(board, 'red'), true)
  assert.strictEqual(xiangqi.isInCheck(board, 'black'), true)
}

{
  const board = Array.from({ length: xiangqi.ROWS }, () => Array(xiangqi.COLS).fill(null))
  board[9][4] = { color: 'red', type: 'general' }
  board[0][4] = { color: 'black', type: 'general' }
  board[4][4] = { color: 'red', type: 'soldier' }

  assert.strictEqual(hasMove(xiangqi.getPseudoMoves(board, 4, 4), 4, 3), true)
  assert.strictEqual(xiangqi.isLegalMove(board, { row: 4, col: 4 }, { row: 3, col: 4 }, 'red'), true)
  assert.strictEqual(xiangqi.isLegalMove(board, { row: 4, col: 4 }, { row: 4, col: 3 }, 'red'), false)
}

console.log('xiangqi rules tests passed')
