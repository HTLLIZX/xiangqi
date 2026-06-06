const gomoku = require('./gomoku')

const DIFFICULTY = {
  low: {
    topPick: 8,
    noise: 34,
    radius: 2
  },
  medium: {
    topPick: 4,
    noise: 14,
    radius: 2
  },
  high: {
    topPick: 1,
    noise: 0,
    radius: 3
  }
}

const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1]
]

function getAiMove(state, color, difficulty = 'medium') {
  const config = DIFFICULTY[difficulty] || DIFFICULTY.medium
  const candidates = getCandidateMoves(state.board, config.radius)

  if (!candidates.length) {
    return null
  }

  const scoredMoves = candidates
    .map(move => ({
      ...move,
      score: scoreMove(state.board, move.row, move.col, color, config)
    }))
    .sort((a, b) => b.score - a.score)

  const pool = scoredMoves.slice(0, Math.min(config.topPick, scoredMoves.length))
  const move = pool[Math.floor(Math.random() * pool.length)]

  return {
    row: move.row,
    col: move.col,
    score: Math.round(move.score)
  }
}

function getCandidateMoves(board, radius) {
  const moves = []
  const seen = new Set()
  let hasStone = false

  for (let row = 0; row < board.length; row += 1) {
    for (let col = 0; col < board[row].length; col += 1) {
      if (!board[row][col]) {
        continue
      }

      hasStone = true
      for (let dr = -radius; dr <= radius; dr += 1) {
        for (let dc = -radius; dc <= radius; dc += 1) {
          const nextRow = row + dr
          const nextCol = col + dc
          const key = `${nextRow}-${nextCol}`
          if (seen.has(key) || !gomoku.isInside(board, nextRow, nextCol) || board[nextRow][nextCol]) {
            continue
          }
          seen.add(key)
          moves.push({ row: nextRow, col: nextCol })
        }
      }
    }
  }

  if (!hasStone) {
    const center = Math.floor(board.length / 2)
    return [{ row: center, col: center }]
  }

  return moves
}

function scoreMove(board, row, col, color, config) {
  const opponent = gomoku.opposite(color)
  const ownScore = scoreColor(board, row, col, color)
  const opponentScore = scoreColor(board, row, col, opponent)
  const center = (board.length - 1) / 2
  const centerBonus = Math.max(0, 18 - Math.abs(row - center) - Math.abs(col - center))

  if (ownScore >= 1000000) {
    return ownScore
  }
  if (opponentScore >= 1000000) {
    return opponentScore - 1
  }

  return ownScore + opponentScore * 0.92 + centerBonus + randomNoise(config.noise)
}

function scoreColor(board, row, col, color) {
  let best = 0
  for (let i = 0; i < DIRECTIONS.length; i += 1) {
    const [dr, dc] = DIRECTIONS[i]
    const forward = countInDirection(board, row, col, dr, dc, color)
    const backward = countInDirection(board, row, col, -dr, -dc, color)
    const count = forward.count + backward.count + 1
    const openEnds = (forward.open ? 1 : 0) + (backward.open ? 1 : 0)
    best = Math.max(best, patternScore(count, openEnds))
  }
  return best
}

function countInDirection(board, row, col, dr, dc, color) {
  let count = 0
  let nextRow = row + dr
  let nextCol = col + dc
  while (gomoku.isInside(board, nextRow, nextCol) && board[nextRow][nextCol] === color) {
    count += 1
    nextRow += dr
    nextCol += dc
  }

  return {
    count,
    open: gomoku.isInside(board, nextRow, nextCol) && !board[nextRow][nextCol]
  }
}

function patternScore(count, openEnds) {
  if (count >= 5) {
    return 1000000
  }
  if (count === 4 && openEnds === 2) {
    return 120000
  }
  if (count === 4 && openEnds === 1) {
    return 26000
  }
  if (count === 3 && openEnds === 2) {
    return 9000
  }
  if (count === 3 && openEnds === 1) {
    return 1200
  }
  if (count === 2 && openEnds === 2) {
    return 520
  }
  if (count === 2 && openEnds === 1) {
    return 130
  }
  if (count === 1 && openEnds === 2) {
    return 28
  }
  return 8
}

function randomNoise(amount) {
  if (!amount) {
    return 0
  }
  return (Math.random() - 0.5) * amount
}

module.exports = {
  getAiMove
}
