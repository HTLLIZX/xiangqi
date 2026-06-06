const xiangqi = require('./xiangqi')

const PIECE_VALUE = {
  general: 10000,
  rook: 600,
  cannon: 360,
  horse: 300,
  soldier: 90,
  advisor: 120,
  elephant: 120
}

const DIFFICULTY = {
  low: {
    depth: 3,
    maxMoves: 26,
    noise: 0,
    randomPick: 0,
    timeLimitMs: 1400
  },
  medium: {
    depth: 4,
    maxMoves: 22,
    noise: 0,
    randomPick: 0,
    timeLimitMs: 2600
  },
  high: {
    depth: 6,
    maxMoves: 16,
    noise: 0,
    randomPick: 0,
    timeLimitMs: 7000
  }
}

const CHECKMATE_SCORE = 1000000

function getAiMove(board, color, difficulty = 'medium') {
  const config = DIFFICULTY[difficulty] || DIFFICULTY.medium
  const context = {
    deadline: Date.now() + config.timeLimitMs,
    table: new Map(),
    timedOut: false
  }
  const moves = buildOrderedMoves(board, color, config.maxMoves, config)
  if (!moves.length) {
    return null
  }

  if (Math.random() < config.randomPick) {
    return pickLowLevelMove(board, color, moves)
  }

  let bestMove = moves[0]
  let bestScore = -Infinity
  let alpha = -Infinity
  const beta = Infinity

  for (let i = 0; i < moves.length; i += 1) {
    if (isTimedOut(context)) {
      break
    }

    const move = moves[i]
    const nextBoard = applyKnownLegalMove(board, move.from, move.to)
    const score = search(
      nextBoard,
      xiangqi.opposite(color),
      color,
      config.depth - 1,
      alpha,
      beta,
      config,
      context
    ) + randomNoise(config.noise)

    if (score > bestScore) {
      bestScore = score
      bestMove = move
    }
    alpha = Math.max(alpha, bestScore)
  }

  return {
    from: bestMove.from,
    to: bestMove.to,
    score: Math.round(bestScore),
    depth: config.depth,
    timedOut: context.timedOut
  }
}

function pickLowLevelMove(board, color, moves) {
  const captures = moves.filter(move => board[move.to.row][move.to.col])
  const pool = captures.length && Math.random() > 0.25 ? captures : moves
  const move = pool[Math.floor(Math.random() * pool.length)]
  return {
    from: move.from,
    to: move.to,
    score: evaluateBoard(board, color)
  }
}

function search(board, turn, aiColor, depth, alpha, beta, config, context) {
  if (isTimedOut(context)) {
    return evaluateBoard(board, aiColor, false)
  }

  const terminalScore = getTerminalScore(board, turn, aiColor, depth)
  if (terminalScore !== null) {
    return terminalScore
  }

  if (depth <= 0) {
    return evaluateBoard(board, aiColor, false)
  }

  const tableKey = `${depth}|${turn}|${boardKey(board)}`
  const cached = context.table.get(tableKey)
  if (cached !== undefined) {
    return cached
  }

  const moves = buildOrderedMoves(board, turn, getMoveLimit(config, depth), config)
  if (!moves.length) {
    const sideLoses = xiangqi.isInCheck(board, turn)
    if (!sideLoses) {
      return turn === aiColor ? -50000 : 50000
    }
    return turn === aiColor ? -CHECKMATE_SCORE - depth : CHECKMATE_SCORE + depth
  }

  let result
  if (turn === aiColor) {
    let best = -Infinity
    for (let i = 0; i < moves.length; i += 1) {
      if (isTimedOut(context)) {
        break
      }
      const move = moves[i]
      const nextBoard = applyKnownLegalMove(board, move.from, move.to)
      best = Math.max(best, search(nextBoard, xiangqi.opposite(turn), aiColor, depth - 1, alpha, beta, config, context))
      alpha = Math.max(alpha, best)
      if (alpha >= beta) {
        break
      }
    }
    result = best
  } else {
    let best = Infinity
    for (let i = 0; i < moves.length; i += 1) {
      if (isTimedOut(context)) {
        break
      }
      const move = moves[i]
      const nextBoard = applyKnownLegalMove(board, move.from, move.to)
      best = Math.min(best, search(nextBoard, xiangqi.opposite(turn), aiColor, depth - 1, alpha, beta, config, context))
      beta = Math.min(beta, best)
      if (alpha >= beta) {
        break
      }
    }
    result = best
  }

  if (!context.timedOut) {
    context.table.set(tableKey, result)
  }
  return result
}

function getTerminalScore(board, turn, aiColor, depth) {
  if (!xiangqi.findGeneral(board, aiColor)) {
    return -CHECKMATE_SCORE - depth
  }

  const opponent = xiangqi.opposite(aiColor)
  if (!xiangqi.findGeneral(board, opponent)) {
    return CHECKMATE_SCORE + depth
  }

  return null
}

function buildOrderedMoves(board, color, maxMoves, config) {
  return xiangqi.getAllLegalMoves(board, color)
    .map(move => ({
      ...move,
      orderScore: scoreMove(board, move, color, config)
    }))
    .sort((a, b) => b.orderScore - a.orderScore)
    .slice(0, maxMoves)
}

function scoreMove(board, move, color, config) {
  const movingPiece = board[move.from.row][move.from.col]
  const capturedPiece = board[move.to.row][move.to.col]
  let score = 0

  if (capturedPiece) {
    score += getPieceValue(capturedPiece) * 12 - getPieceValue(movingPiece)
  }

  if (config.depth <= 4 && givesCheck(board, move, color)) {
    score += 180
  }

  if (movingPiece.type === 'soldier') {
    score += color === 'red' ? (9 - move.to.row) * 5 : move.to.row * 5
  }

  if (movingPiece.type === 'rook' || movingPiece.type === 'cannon') {
    score += 18
  }

  return score
}

function evaluateBoard(board, aiColor, includeMobility = true) {
  const opponent = xiangqi.opposite(aiColor)
  let score = 0

  for (let row = 0; row < xiangqi.ROWS; row += 1) {
    for (let col = 0; col < xiangqi.COLS; col += 1) {
      const piece = board[row][col]
      if (!piece) {
        continue
      }

      const value = getPieceValue(piece) + getPositionBonus(piece, row, col)
      score += piece.color === aiColor ? value : -value
    }
  }

  if (includeMobility) {
    score += xiangqi.getAllLegalMoves(board, aiColor).length * 2
    score -= xiangqi.getAllLegalMoves(board, opponent).length * 2
  }

  if (xiangqi.isInCheck(board, opponent)) {
    score += 90
  }
  if (xiangqi.isInCheck(board, aiColor)) {
    score -= 140
  }

  return score
}

function applyKnownLegalMove(board, from, to) {
  const nextBoard = xiangqi.cloneBoard(board)
  nextBoard[to.row][to.col] = nextBoard[from.row][from.col]
  nextBoard[from.row][from.col] = null
  return nextBoard
}

function givesCheck(board, move, color) {
  const nextBoard = applyKnownLegalMove(board, move.from, move.to)
  return xiangqi.isInCheck(nextBoard, xiangqi.opposite(color))
}

function getMoveLimit(config, depth) {
  if (config.depth < 6) {
    return config.maxMoves
  }
  if (depth >= 5) {
    return config.maxMoves
  }
  if (depth >= 3) {
    return Math.max(12, config.maxMoves - 2)
  }
  return Math.max(10, config.maxMoves - 4)
}

function boardKey(board) {
  let key = ''
  for (let row = 0; row < xiangqi.ROWS; row += 1) {
    for (let col = 0; col < xiangqi.COLS; col += 1) {
      const piece = board[row][col]
      key += piece ? `${piece.color[0]}${piece.type[0]}` : '..'
    }
  }
  return key
}

function isTimedOut(context) {
  if (Date.now() <= context.deadline) {
    return false
  }
  context.timedOut = true
  return true
}

function getPieceValue(piece) {
  return PIECE_VALUE[piece.type] || 0
}

function getPositionBonus(piece, row, col) {
  if (piece.type === 'soldier') {
    const progress = piece.color === 'red' ? 9 - row : row
    const crossed = piece.color === 'red' ? row <= 4 : row >= 5
    return progress * 8 + (crossed ? 35 : 0)
  }

  if (piece.type === 'horse') {
    return 24 - Math.abs(4 - col) * 4 - Math.abs(4.5 - row) * 2
  }

  if (piece.type === 'rook' || piece.type === 'cannon') {
    return 12 - Math.abs(4 - col) * 2
  }

  return 0
}

function randomNoise(amount) {
  if (!amount) {
    return 0
  }
  return (Math.random() - 0.5) * amount
}

module.exports = {
  getAiMove,
  evaluateBoard
}
