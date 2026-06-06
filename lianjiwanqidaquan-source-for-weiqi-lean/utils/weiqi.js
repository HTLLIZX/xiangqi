const BOARD_SIZE = 19
const MAX_HISTORY = 40

const SIDE_TEXT = {
  black: '黑方',
  white: '白方'
}

const COLUMN_TEXT = 'ABCDEFGHJKLMNOPQRST'

function createEmptyBoard(size = BOARD_SIZE) {
  return Array.from({ length: size }, () => Array(size).fill(null))
}

function createInitialState(size = BOARD_SIZE) {
  const board = createEmptyBoard(size)
  return {
    board,
    turn: 'black',
    captures: {
      black: 0,
      white: 0
    },
    moveNumber: 0,
    history: [boardKey(board)],
    consecutivePasses: 0,
    gameOver: false,
    historyText: [],
    lastMove: null
  }
}

function cloneBoard(board) {
  return board.map(row => row.slice())
}

function cloneState(state) {
  return {
    board: cloneBoard(state.board),
    turn: state.turn,
    captures: {
      black: state.captures ? state.captures.black || 0 : 0,
      white: state.captures ? state.captures.white || 0 : 0
    },
    moveNumber: state.moveNumber || 0,
    history: (state.history && state.history.length ? state.history : [boardKey(state.board)]).slice(),
    consecutivePasses: state.consecutivePasses || 0,
    gameOver: Boolean(state.gameOver),
    historyText: (state.historyText || []).slice(),
    lastMove: cloneMove(state.lastMove)
  }
}

function cloneMove(move) {
  if (!move) {
    return null
  }
  return { ...move }
}

function opposite(color) {
  return color === 'black' ? 'white' : 'black'
}

function sideText(color) {
  return SIDE_TEXT[color] || ''
}

function boardSize(board) {
  return board.length
}

function isInside(board, row, col) {
  const size = boardSize(board)
  return row >= 0 && row < size && col >= 0 && col < size
}

function neighbors(board, row, col) {
  return [
    { row: row - 1, col },
    { row: row + 1, col },
    { row, col: col - 1 },
    { row, col: col + 1 }
  ].filter(point => isInside(board, point.row, point.col))
}

function pointKey(row, col) {
  return `${row}-${col}`
}

function getGroup(board, row, col) {
  if (!isInside(board, row, col) || !board[row][col]) {
    return []
  }

  const color = board[row][col]
  const group = []
  const stack = [{ row, col }]
  const visited = new Set()

  while (stack.length) {
    const point = stack.pop()
    const key = pointKey(point.row, point.col)
    if (visited.has(key)) {
      continue
    }
    visited.add(key)
    group.push(point)

    neighbors(board, point.row, point.col).forEach(next => {
      if (board[next.row][next.col] === color) {
        stack.push(next)
      }
    })
  }

  return group
}

function countLiberties(board, group) {
  const liberties = new Set()
  group.forEach(point => {
    neighbors(board, point.row, point.col).forEach(next => {
      if (!board[next.row][next.col]) {
        liberties.add(pointKey(next.row, next.col))
      }
    })
  })
  return liberties.size
}

function removeGroup(board, group) {
  group.forEach(point => {
    board[point.row][point.col] = null
  })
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
  const opponent = opposite(color)
  const capturedGroups = new Set()
  let capturedCount = 0

  board[row][col] = color

  neighbors(board, row, col).forEach(next => {
    if (board[next.row][next.col] !== opponent) {
      return
    }

    const group = getGroup(board, next.row, next.col)
    const groupKey = group.map(point => pointKey(point.row, point.col)).sort().join('|')
    if (capturedGroups.has(groupKey) || countLiberties(board, group) > 0) {
      return
    }

    capturedGroups.add(groupKey)
    capturedCount += group.length
    removeGroup(board, group)
  })

  const ownGroup = getGroup(board, row, col)
  if (countLiberties(board, ownGroup) === 0) {
    return invalid('禁入点，不能自杀', state)
  }

  const nextBoardKey = boardKey(board)
  const previousBoardKey = current.history[current.history.length - 2]
  if (previousBoardKey && nextBoardKey === previousBoardKey) {
    return invalid('打劫禁手，不能立即回提', state)
  }

  const moveNumber = current.moveNumber + 1
  const captures = {
    ...current.captures,
    [color]: current.captures[color] + capturedCount
  }
  const historyText = [
    describeMove(color, row, col, capturedCount),
    ...current.historyText
  ].slice(0, MAX_HISTORY)

  return {
    ok: true,
    state: {
      board,
      turn: opponent,
      captures,
      moveNumber,
      history: current.history.concat(nextBoardKey),
      consecutivePasses: 0,
      gameOver: false,
      historyText,
      lastMove: {
        type: 'stone',
        color,
        row,
        col,
        capturedCount
      }
    },
    capturedCount
  }
}

function passTurn(state) {
  const current = cloneState(state)
  if (current.gameOver) {
    return invalid('对局已结束', state)
  }

  const color = current.turn
  const consecutivePasses = current.consecutivePasses + 1
  const gameOver = consecutivePasses >= 2
  const boardKeyText = boardKey(current.board)

  return {
    ok: true,
    state: {
      ...current,
      turn: opposite(color),
      moveNumber: current.moveNumber + 1,
      history: current.history.concat(boardKeyText),
      consecutivePasses,
      gameOver,
      historyText: [
        `${sideText(color)} 停一手`,
        ...current.historyText
      ].slice(0, MAX_HISTORY),
      lastMove: {
        type: 'pass',
        color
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

function getLegalMoves(state, color = state.turn) {
  if (state.gameOver) {
    return []
  }

  const testState = color === state.turn ? state : {
    ...cloneState(state),
    turn: color
  }
  const moves = []
  const size = boardSize(testState.board)

  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (testState.board[row][col]) {
        continue
      }

      const result = placeStone(testState, row, col)
      if (result.ok) {
        moves.push({
          row,
          col,
          capturedCount: result.capturedCount,
          state: result.state
        })
      }
    }
  }

  return moves
}

function describeMove(color, row, col, capturedCount = 0) {
  const captureText = capturedCount ? ` 提${capturedCount}子` : ''
  return `${sideText(color)} ${coordText(row, col)}${captureText}`
}

function coordText(row, col, size = BOARD_SIZE) {
  const letter = COLUMN_TEXT[col] || String(col + 1)
  return `${letter}${size - row}`
}

function boardKey(board) {
  return board.map(row => row.map(stone => {
    if (stone === 'black') {
      return 'b'
    }
    if (stone === 'white') {
      return 'w'
    }
    return '.'
  }).join('')).join('/')
}

module.exports = {
  BOARD_SIZE,
  createEmptyBoard,
  createInitialState,
  cloneBoard,
  cloneState,
  opposite,
  sideText,
  isInside,
  getGroup,
  countLiberties,
  getLegalMoves,
  placeStone,
  passTurn,
  coordText,
  boardKey
}
