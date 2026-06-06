const weiqi = require('./weiqi')

const DIFFICULTY = {
  low: {
    topPick: 8,
    noise: 40,
    preferPassAfter: 180
  },
  medium: {
    topPick: 4,
    noise: 18,
    preferPassAfter: 220
  },
  high: {
    topPick: 1,
    noise: 6,
    preferPassAfter: 260
  }
}

function getAiMove(state, color, difficulty = 'medium') {
  const config = DIFFICULTY[difficulty] || DIFFICULTY.medium
  const moves = weiqi.getLegalMoves(state, color)

  if (!moves.length) {
    return {
      type: 'pass',
      score: -Infinity
    }
  }

  const scoredMoves = moves
    .map(move => ({
      ...move,
      score: scoreMove(state, move, color, config)
    }))
    .sort((a, b) => b.score - a.score)

  const bestScore = scoredMoves[0].score
  if (state.moveNumber > config.preferPassAfter && bestScore < 8) {
    return {
      type: 'pass',
      score: bestScore
    }
  }

  const pool = scoredMoves.slice(0, Math.min(config.topPick, scoredMoves.length))
  const pick = pool[Math.floor(Math.random() * pool.length)]
  return {
    type: 'place',
    row: pick.row,
    col: pick.col,
    score: Math.round(pick.score)
  }
}

function scoreMove(state, move, color, config) {
  const board = state.board
  const nextBoard = move.state.board
  const size = board.length
  const opponent = weiqi.opposite(color)
  const ownGroup = weiqi.getGroup(nextBoard, move.row, move.col)
  const liberties = weiqi.countLiberties(nextBoard, ownGroup)
  let score = 0

  score += move.capturedCount * 260
  score += liberties * 10
  score += centerBonus(move.row, move.col, size)
  score += openingShapeBonus(move.row, move.col, size, state.moveNumber)

  neighbors(board, move.row, move.col).forEach(point => {
    const stone = board[point.row][point.col]
    if (stone === color) {
      score += 18
    } else if (stone === opponent) {
      score += 10
      const group = weiqi.getGroup(board, point.row, point.col)
      const groupLiberties = weiqi.countLiberties(board, group)
      if (groupLiberties === 1) {
        score += 120
      } else if (groupLiberties === 2) {
        score += 34
      }
    }
  })

  if (liberties <= 1) {
    score -= 120
  } else if (liberties === 2) {
    score -= 22
  }

  score -= localCaptureRisk(ownGroup, liberties) * 28
  score += randomNoise(config.noise)

  return score
}

function neighbors(board, row, col) {
  return [
    { row: row - 1, col },
    { row: row + 1, col },
    { row, col: col - 1 },
    { row, col: col + 1 }
  ].filter(point => weiqi.isInside(board, point.row, point.col))
}

function centerBonus(row, col, size) {
  const center = (size - 1) / 2
  const distance = Math.abs(row - center) + Math.abs(col - center)
  return Math.max(0, 18 - distance)
}

function openingShapeBonus(row, col, size, moveNumber) {
  if (size !== 19 || moveNumber > 36) {
    return 0
  }

  const starLines = [3, 9, 15]
  const nearest = starLines.reduce((best, starRow) => {
    return Math.min(best, ...starLines.map(starCol => Math.abs(row - starRow) + Math.abs(col - starCol)))
  }, Infinity)

  return Math.max(0, 34 - nearest * 10)
}

function localCaptureRisk(group, liberties) {
  if (liberties > 1) {
    return 0
  }
  return group.length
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
