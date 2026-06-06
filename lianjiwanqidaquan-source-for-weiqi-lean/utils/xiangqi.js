const ROWS = 10
const COLS = 9

const PIECE_TEXT = {
  red: {
    general: '帅',
    advisor: '仕',
    elephant: '相',
    horse: '马',
    rook: '车',
    cannon: '炮',
    soldier: '兵'
  },
  black: {
    general: '将',
    advisor: '士',
    elephant: '象',
    horse: '马',
    rook: '车',
    cannon: '炮',
    soldier: '卒'
  }
}

const SIDE_TEXT = {
  red: '红方',
  black: '黑方'
}

function createEmptyBoard() {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null))
}

function createPiece(color, type) {
  return { color, type }
}

function createInitialBoard() {
  const board = createEmptyBoard()

  const backRank = ['rook', 'horse', 'elephant', 'advisor', 'general', 'advisor', 'elephant', 'horse', 'rook']
  backRank.forEach((type, col) => {
    board[0][col] = createPiece('black', type)
    board[9][col] = createPiece('red', type)
  })

  board[2][1] = createPiece('black', 'cannon')
  board[2][7] = createPiece('black', 'cannon')
  board[7][1] = createPiece('red', 'cannon')
  board[7][7] = createPiece('red', 'cannon')

  for (let col = 0; col < COLS; col += 2) {
    board[3][col] = createPiece('black', 'soldier')
    board[6][col] = createPiece('red', 'soldier')
  }

  return board
}

function cloneBoard(board) {
  return board.map(row => row.map(piece => piece ? { ...piece } : null))
}

function opposite(color) {
  return color === 'red' ? 'black' : 'red'
}

function isInside(row, col) {
  return row >= 0 && row < ROWS && col >= 0 && col < COLS
}

function samePoint(a, b) {
  return a.row === b.row && a.col === b.col
}

function pieceText(piece) {
  return piece ? PIECE_TEXT[piece.color][piece.type] : ''
}

function sideText(color) {
  return SIDE_TEXT[color]
}

function palaceRows(color) {
  return color === 'red' ? [7, 8, 9] : [0, 1, 2]
}

function isInPalace(color, row, col) {
  return col >= 3 && col <= 5 && palaceRows(color).includes(row)
}

function hasCrossedRiver(color, row) {
  return color === 'red' ? row <= 4 : row >= 5
}

function addMoveIfAvailable(board, piece, moves, row, col) {
  if (!isInside(row, col)) {
    return
  }

  const target = board[row][col]
  if (!target || target.color !== piece.color) {
    moves.push({ row, col })
  }
}

function getSlidingMoves(board, row, col, piece) {
  const moves = []
  const directions = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ]

  directions.forEach(([dr, dc]) => {
    let nextRow = row + dr
    let nextCol = col + dc
    while (isInside(nextRow, nextCol)) {
      const target = board[nextRow][nextCol]
      if (!target) {
        moves.push({ row: nextRow, col: nextCol })
      } else {
        if (target.color !== piece.color) {
          moves.push({ row: nextRow, col: nextCol })
        }
        break
      }
      nextRow += dr
      nextCol += dc
    }
  })

  return moves
}

function getCannonMoves(board, row, col, piece) {
  const moves = []
  const directions = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ]

  directions.forEach(([dr, dc]) => {
    let nextRow = row + dr
    let nextCol = col + dc
    let screenFound = false

    while (isInside(nextRow, nextCol)) {
      const target = board[nextRow][nextCol]
      if (!screenFound) {
        if (!target) {
          moves.push({ row: nextRow, col: nextCol })
        } else {
          screenFound = true
        }
      } else if (target) {
        if (target.color !== piece.color) {
          moves.push({ row: nextRow, col: nextCol })
        }
        break
      }

      nextRow += dr
      nextCol += dc
    }
  })

  return moves
}

function getHorseMoves(board, row, col, piece) {
  const candidates = [
    { dr: -2, dc: -1, legRow: row - 1, legCol: col },
    { dr: -2, dc: 1, legRow: row - 1, legCol: col },
    { dr: 2, dc: -1, legRow: row + 1, legCol: col },
    { dr: 2, dc: 1, legRow: row + 1, legCol: col },
    { dr: -1, dc: -2, legRow: row, legCol: col - 1 },
    { dr: 1, dc: -2, legRow: row, legCol: col - 1 },
    { dr: -1, dc: 2, legRow: row, legCol: col + 1 },
    { dr: 1, dc: 2, legRow: row, legCol: col + 1 }
  ]

  const moves = []
  candidates.forEach(candidate => {
    const nextRow = row + candidate.dr
    const nextCol = col + candidate.dc
    if (!isInside(nextRow, nextCol) || board[candidate.legRow][candidate.legCol]) {
      return
    }
    addMoveIfAvailable(board, piece, moves, nextRow, nextCol)
  })

  return moves
}

function getElephantMoves(board, row, col, piece) {
  const moves = []
  const candidates = [
    [-2, -2],
    [-2, 2],
    [2, -2],
    [2, 2]
  ]

  candidates.forEach(([dr, dc]) => {
    const nextRow = row + dr
    const nextCol = col + dc
    const eyeRow = row + dr / 2
    const eyeCol = col + dc / 2

    if (!isInside(nextRow, nextCol) || board[eyeRow][eyeCol]) {
      return
    }
    if (piece.color === 'red' && nextRow < 5) {
      return
    }
    if (piece.color === 'black' && nextRow > 4) {
      return
    }

    addMoveIfAvailable(board, piece, moves, nextRow, nextCol)
  })

  return moves
}

function getAdvisorMoves(board, row, col, piece) {
  const moves = []
  const candidates = [
    [-1, -1],
    [-1, 1],
    [1, -1],
    [1, 1]
  ]

  candidates.forEach(([dr, dc]) => {
    const nextRow = row + dr
    const nextCol = col + dc
    if (isInPalace(piece.color, nextRow, nextCol)) {
      addMoveIfAvailable(board, piece, moves, nextRow, nextCol)
    }
  })

  return moves
}

function findGeneral(board, color) {
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const piece = board[row][col]
      if (piece && piece.color === color && piece.type === 'general') {
        return { row, col }
      }
    }
  }
  return null
}

function getGeneralMoves(board, row, col, piece) {
  const moves = []
  const candidates = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1]
  ]

  candidates.forEach(([dr, dc]) => {
    const nextRow = row + dr
    const nextCol = col + dc
    if (isInPalace(piece.color, nextRow, nextCol)) {
      addMoveIfAvailable(board, piece, moves, nextRow, nextCol)
    }
  })

  const verticalDirections = [-1, 1]
  verticalDirections.forEach(direction => {
    let nextRow = row + direction
    while (isInside(nextRow, col)) {
      const target = board[nextRow][col]
      if (target) {
        if (target.color !== piece.color && target.type === 'general') {
          moves.push({ row: nextRow, col })
        }
        break
      }
      nextRow += direction
    }
  })

  return moves
}

function getSoldierMoves(board, row, col, piece) {
  const moves = []
  const forward = piece.color === 'red' ? -1 : 1

  addMoveIfAvailable(board, piece, moves, row + forward, col)

  if (hasCrossedRiver(piece.color, row)) {
    addMoveIfAvailable(board, piece, moves, row, col - 1)
    addMoveIfAvailable(board, piece, moves, row, col + 1)
  }

  return moves
}

function getPseudoMoves(board, row, col) {
  if (!isInside(row, col)) {
    return []
  }

  const piece = board[row][col]
  if (!piece) {
    return []
  }

  if (piece.type === 'rook') {
    return getSlidingMoves(board, row, col, piece)
  }
  if (piece.type === 'horse') {
    return getHorseMoves(board, row, col, piece)
  }
  if (piece.type === 'elephant') {
    return getElephantMoves(board, row, col, piece)
  }
  if (piece.type === 'advisor') {
    return getAdvisorMoves(board, row, col, piece)
  }
  if (piece.type === 'general') {
    return getGeneralMoves(board, row, col, piece)
  }
  if (piece.type === 'cannon') {
    return getCannonMoves(board, row, col, piece)
  }
  if (piece.type === 'soldier') {
    return getSoldierMoves(board, row, col, piece)
  }

  return []
}

function applyMove(board, from, to) {
  const nextBoard = cloneBoard(board)
  nextBoard[to.row][to.col] = nextBoard[from.row][from.col]
  nextBoard[from.row][from.col] = null
  return nextBoard
}

function isInCheck(board, color) {
  const general = findGeneral(board, color)
  if (!general) {
    return true
  }

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const piece = board[row][col]
      if (!piece || piece.color === color) {
        continue
      }

      const attacks = getPseudoMoves(board, row, col)
      if (attacks.some(move => samePoint(move, general))) {
        return true
      }
    }
  }

  return false
}

function getLegalMoves(board, row, col) {
  if (!isInside(row, col)) {
    return []
  }

  const piece = board[row][col]
  if (!piece) {
    return []
  }

  return getPseudoMoves(board, row, col).filter(move => {
    const nextBoard = applyMove(board, { row, col }, move)
    return !isInCheck(nextBoard, piece.color)
  })
}

function isLegalMove(board, from, to, turn) {
  if (!isInside(from.row, from.col) || !isInside(to.row, to.col)) {
    return false
  }

  const piece = board[from.row][from.col]
  if (!piece || (turn && piece.color !== turn)) {
    return false
  }

  return getLegalMoves(board, from.row, from.col).some(move => samePoint(move, to))
}

function movePiece(board, from, to, turn) {
  if (!isLegalMove(board, from, to, turn)) {
    return null
  }
  return applyMove(board, from, to)
}

function getAllLegalMoves(board, color) {
  const moves = []
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const piece = board[row][col]
      if (!piece || piece.color !== color) {
        continue
      }

      getLegalMoves(board, row, col).forEach(to => {
        moves.push({ from: { row, col }, to })
      })
    }
  }
  return moves
}

function coordText(point) {
  return `${point.col + 1},${point.row + 1}`
}

function describeMove(piece, from, to, capture) {
  const captureText = capture ? `吃${pieceText(capture)}` : '至'
  return `${sideText(piece.color)} ${pieceText(piece)} ${coordText(from)} ${captureText} ${coordText(to)}`
}

module.exports = {
  ROWS,
  COLS,
  createInitialBoard,
  cloneBoard,
  opposite,
  pieceText,
  sideText,
  findGeneral,
  getPseudoMoves,
  getLegalMoves,
  getAllLegalMoves,
  isInCheck,
  isLegalMove,
  movePiece,
  describeMove
}
