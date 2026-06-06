const BOARD_SIZE = 15
const WIN_LENGTH = 5
const MAX_HISTORY = 40

const SIDE_TEXT = {
  black: '黑方',
  white: '白方'
}

const COLUMN_TEXT = 'ABCDEFGHIJKLMNO'
const DIRECTIONS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1]
]

function createEmptyBoard(size = BOARD_SIZE) {
  return Array.from({ length: size }, () => Array(size).fill(null))
}

function createInitialState(size = BOARD_SIZE) {
  return {
    board: createEmptyBoard(size),
    turn: 'black',
    moveNumber: 0,
    gameOver: false,
    winner: null,
    winLine: [],
    historyText: [],
    lastMove: null
  }
}

function cloneBoard(board) {
  return board.map(row => row.slice())
}

function clonePoint(point) {
  return point ? { ...point } : null
}

function cloneState(state) {
  return {
    board: cloneBoard(state.board),
    turn: state.turn,
    moveNumber: state.moveNumber || 0,
    gameOver: Boolean(state.gameOver),
    winner: state.winner || null,
    winLine: (state.winLine || []).map(point => ({ ...point })),
    historyText: (state.historyText || []).slice(),
    lastMove: clonePoint(state.lastMove)
  }
}

function opposite(color) {
  return color === 'black' ? 'white' : 'black'
}

function sideText(color) {
  return SIDE_TEXT[color] || ''
}

function isInside(board, row, col) {
  const size = board.length
  return row >= 0 && row < size && col >= 0 && col < size
}

function placeStone(state, row, col) {
  const current = cloneState(state)
  const color = current.turn

  if (current.gameOver) {
    return invalid('对局已结束', state)
  }
  if (!isInside(current.board, row, col)) {
    return invalid('落点超出棋盘', state)
  }
  if (current.board[row][col]) {
    return invalid('这里已经有棋子', state)
  }

  const board = cloneBoard(current.board)
  board[row][col] = color

  const winLine = getWinLine(board, row, col)
  const winner = winLine.length ? color : null
  const boardFull = !winner && isBoardFull(board)
  const moveNumber = current.moveNumber + 1
  const historyText = [
    describeMove(color, row, col, winner),
    ...current.historyText
  ].slice(0, MAX_HISTORY)

  return {
    ok: true,
    state: {
      board,
      turn: winner || boardFull ? color : opposite(color),
      moveNumber,
      gameOver: Boolean(winner || boardFull),
      winner,
      winLine,
      historyText,
      lastMove: {
        color,
        row,
        col
      }
    }
  }
}

function invalid(error, state) {
  return {
    ok: false,
    error,
    state
  }
}

function getWinLine(board, row, col) {
  const color = board[row][col]
  if (!color) {
    return []
  }

  for (let i = 0; i < DIRECTIONS.length; i += 1) {
    const [dr, dc] = DIRECTIONS[i]
    const line = collectLine(board, row, col, dr, dc, color)
    if (line.length >= WIN_LENGTH) {
      return line
    }
  }

  return []
}

function collectLine(board, row, col, dr, dc, color) {
  const line = [{ row, col }]
  let nextRow = row + dr
  let nextCol = col + dc
  while (isInside(board, nextRow, nextCol) && board[nextRow][nextCol] === color) {
    line.push({ row: nextRow, col: nextCol })
    nextRow += dr
    nextCol += dc
  }

  nextRow = row - dr
  nextCol = col - dc
  while (isInside(board, nextRow, nextCol) && board[nextRow][nextCol] === color) {
    line.unshift({ row: nextRow, col: nextCol })
    nextRow -= dr
    nextCol -= dc
  }

  return line
}

function isBoardFull(board) {
  return board.every(row => row.every(Boolean))
}

function getLegalMoves(state) {
  if (state.gameOver) {
    return []
  }

  const moves = []
  for (let row = 0; row < state.board.length; row += 1) {
    for (let col = 0; col < state.board[row].length; col += 1) {
      if (!state.board[row][col]) {
        moves.push({ row, col })
      }
    }
  }
  return moves
}

function coordText(row, col) {
  const letter = COLUMN_TEXT[col] || String(col + 1)
  return `${letter}${row + 1}`
}

function describeMove(color, row, col, winner) {
  const winText = winner ? ' 成五' : ''
  return `${sideText(color)} ${coordText(row, col)}${winText}`
}

module.exports = {
  BOARD_SIZE,
  WIN_LENGTH,
  createEmptyBoard,
  createInitialState,
  cloneBoard,
  cloneState,
  opposite,
  sideText,
  isInside,
  getLegalMoves,
  getWinLine,
  placeStone,
  coordText
}
