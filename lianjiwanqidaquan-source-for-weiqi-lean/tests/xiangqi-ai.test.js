const assert = require('node:assert')
const xiangqi = require('../utils/xiangqi')
const xiangqiAi = require('../utils/xiangqi-ai')

{
  const board = xiangqi.createInitialBoard()
  ;['low', 'medium', 'high'].forEach(difficulty => {
    const move = xiangqiAi.getAiMove(board, 'red', difficulty)
    assert.ok(move, `${difficulty} should return a move`)
    assert.strictEqual(xiangqi.isLegalMove(board, move.from, move.to, 'red'), true)
  })
}

{
  const board = xiangqi.createInitialBoard()
  const afterRedMove = xiangqi.movePiece(board, { row: 6, col: 0 }, { row: 5, col: 0 }, 'red')
  const move = xiangqiAi.getAiMove(afterRedMove, 'black', 'medium')
  assert.ok(move)
  assert.strictEqual(xiangqi.isLegalMove(afterRedMove, move.from, move.to, 'black'), true)
}

{
  const board = xiangqi.createInitialBoard()
  const score = xiangqiAi.evaluateBoard(board, 'red')
  assert.strictEqual(typeof score, 'number')
}

console.log('xiangqi ai tests passed')
