const gomoku = require('../../utils/gomoku')
const gomokuAi = require('../../utils/gomoku-ai')

const PLAYER_COLOR_BY_SEAT = ['black', 'white']
const DIFFICULTY_TEXT = {
  low: '低级 AI',
  medium: '中级 AI',
  high: '高级 AI'
}

const STAR_POINTS = new Set([
  '3-3',
  '3-7',
  '3-11',
  '7-3',
  '7-7',
  '7-11',
  '11-3',
  '11-7',
  '11-11'
])

function clonePoint(point) {
  return point ? { ...point } : null
}

Page({
  data: {
    points: [],
    gridLines: [],
    boardGridStyle: '',
    turn: 'black',
    turnLabel: '黑方',
    statusText: '黑方落子',
    gameOver: false,
    winner: null,
    moveNumber: 0,
    canUndo: false,
    isRoomMode: false,
    isAiMode: false,
    roomId: '',
    playerColor: 'black',
    aiColor: 'white',
    aiDifficulty: 'medium',
    aiDifficultyLabel: '中级 AI',
    aiThinking: false,
    playerSideLabel: '黑方',
    canControlTurn: true,
    controlHintText: '本地双人模式，双方可在同一设备轮流落子',
    modeTagText: '本地',
    historyText: []
  },

  onLoad(options = {}) {
    this.undoStack = []
    this.setupContext(options)
    this.restart()
  },

  onUnload() {
    this.clearAiTimer()
  },

  setupContext(options) {
    const isAiMode = options.mode === 'ai'
    const isRoomMode = !isAiMode && (options.mode === 'room-preview' || Boolean(options.roomId))
    const seatIndex = Number(options.seat) === 1 ? 1 : 0
    const playerColor = isAiMode
      ? (options.player === 'white' ? 'white' : 'black')
      : PLAYER_COLOR_BY_SEAT[seatIndex]
    const aiColor = gomoku.opposite(playerColor)
    const aiDifficulty = DIFFICULTY_TEXT[options.difficulty] ? options.difficulty : 'medium'
    const playerSideLabel = gomoku.sideText(playerColor)

    this.setData({
      isRoomMode,
      isAiMode,
      roomId: options.roomId || '',
      playerColor,
      aiColor,
      aiDifficulty,
      aiDifficultyLabel: DIFFICULTY_TEXT[aiDifficulty],
      aiThinking: false,
      playerSideLabel,
      canControlTurn: (!isRoomMode && !isAiMode) || playerColor === 'black',
      controlHintText: this.getControlHint({
        isRoomMode,
        isAiMode,
        turn: 'black',
        playerColor,
        aiColor,
        playerSideLabel,
        aiDifficultyLabel: DIFFICULTY_TEXT[aiDifficulty],
        aiThinking: false
      }),
      modeTagText: isAiMode ? DIFFICULTY_TEXT[aiDifficulty] : (isRoomMode ? `房间 ${options.roomId || ''}` : '本地')
    })
  },

  getControlHint({ isRoomMode, isAiMode, turn, playerColor, aiColor, playerSideLabel, aiDifficultyLabel, aiThinking }) {
    if (isAiMode) {
      if (aiThinking || turn === aiColor) {
        return `${aiDifficultyLabel}思考中`
      }
      return turn === playerColor ? `轮到你（${playerSideLabel}）落子` : `等待${gomoku.sideText(turn)}落子`
    }

    if (isRoomMode) {
      return turn === playerColor ? `轮到你（${playerSideLabel}）落子` : `等待${gomoku.sideText(turn)}落子`
    }

    return '本地双人模式，双方可在同一设备轮流落子'
  },

  restart() {
    this.undoStack = []
    this.clearAiTimer()
    this.setData({ aiThinking: false })
    this.setGameState(gomoku.createInitialState())
  },

  undo() {
    if (this.data.aiThinking) {
      return
    }

    const undoStepCount = this.getUndoStepCount(this.state.turn)
    if (!undoStepCount) {
      return
    }

    let previous = null
    for (let i = 0; i < undoStepCount; i += 1) {
      previous = this.undoStack.pop()
    }

    this.setGameState(previous)
  },

  getUndoStepCount(turn) {
    if (!this.undoStack.length) {
      return 0
    }

    if (this.data.isAiMode) {
      if (this.state && this.state.gameOver) {
        return 1
      }

      if (turn === this.data.playerColor) {
        return this.undoStack.length >= 2 ? 2 : 1
      }
    }

    return 1
  },

  onPointTap(event) {
    if (this.state.gameOver || this.data.aiThinking) {
      return
    }

    if (!this.canControlCurrentTurn()) {
      return
    }

    const row = Number(event.currentTarget.dataset.row)
    const col = Number(event.currentTarget.dataset.col)
    this.placeStone(row, col)
  },

  canControlCurrentTurn() {
    if ((!this.data.isRoomMode && !this.data.isAiMode) || this.state.turn === this.data.playerColor) {
      return true
    }

    wx.showToast({
      title: this.data.isAiMode ? '等待软件落子' : `等待${gomoku.sideText(this.state.turn)}落子`,
      icon: 'none'
    })
    return false
  },

  placeStone(row, col) {
    const result = gomoku.placeStone(this.state, row, col)
    if (!result.ok) {
      wx.showToast({
        title: result.error,
        icon: 'none'
      })
      return false
    }

    this.undoStack.push(gomoku.cloneState(this.state))
    this.setGameState(result.state)
    return true
  },

  setGameState(state) {
    this.state = gomoku.cloneState(state)
    const boardLayout = this.getBoardLayout(this.state.board.length)

    const canControlTurn = (!this.data.isRoomMode && !this.data.isAiMode) || this.state.turn === this.data.playerColor
    const controlHintText = this.getControlHint({
      isRoomMode: this.data.isRoomMode,
      isAiMode: this.data.isAiMode,
      turn: this.state.turn,
      playerColor: this.data.playerColor,
      aiColor: this.data.aiColor,
      playerSideLabel: this.data.playerSideLabel,
      aiDifficultyLabel: this.data.aiDifficultyLabel,
      aiThinking: this.data.aiThinking
    })

    this.setData({
      points: this.buildPoints(this.state, boardLayout),
      gridLines: this.buildGridLines(this.state.board.length, boardLayout),
      boardGridStyle: boardLayout.boardGridStyle,
      turn: this.state.turn,
      turnLabel: gomoku.sideText(this.state.turn),
      statusText: this.getStatusText(this.state),
      gameOver: this.state.gameOver,
      winner: this.state.winner,
      moveNumber: this.state.moveNumber,
      canUndo: this.getUndoStepCount(this.state.turn) > 0,
      canControlTurn,
      controlHintText,
      historyText: this.state.historyText
    })

    this.queueAiMoveIfNeeded()
  },

  getStatusText(state) {
    if (state.winner) {
      return `${gomoku.sideText(state.winner)}五子连珠`
    }
    if (state.gameOver) {
      return '棋盘已满，平局'
    }
    if (this.data.aiThinking && state.turn === this.data.aiColor) {
      return `${this.data.aiDifficultyLabel}思考中`
    }
    return `${gomoku.sideText(state.turn)}落子`
  },

  queueAiMoveIfNeeded() {
    if (!this.data.isAiMode || this.state.gameOver || this.state.turn !== this.data.aiColor || this.aiTimer) {
      return
    }

    this.setData({
      aiThinking: true,
      canControlTurn: false,
      statusText: `${this.data.aiDifficultyLabel}思考中`,
      controlHintText: `${this.data.aiDifficultyLabel}思考中`
    })

    const delay = this.data.aiDifficulty === 'high' ? 520 : this.data.aiDifficulty === 'medium' ? 360 : 240
    this.aiTimer = setTimeout(() => {
      this.aiTimer = null
      this.makeAiMove()
    }, delay)
  },

  makeAiMove() {
    if (!this.data.isAiMode || this.state.gameOver || this.state.turn !== this.data.aiColor) {
      this.setData({ aiThinking: false })
      return
    }

    const move = gomokuAi.getAiMove(this.state, this.data.aiColor, this.data.aiDifficulty)
    this.setData({ aiThinking: false })

    if (move) {
      this.placeStone(move.row, move.col)
    }
  },

  clearAiTimer() {
    if (this.aiTimer) {
      clearTimeout(this.aiTimer)
      this.aiTimer = null
    }
  },

  buildPoints(state, layout = this.getBoardLayout(state.board.length)) {
    const lastMove = clonePoint(state.lastMove)
    const winKeys = new Set(state.winLine.map(point => `${point.row}-${point.col}`))
    const points = []

    for (let row = 0; row < state.board.length; row += 1) {
      for (let col = 0; col < state.board[row].length; col += 1) {
        const key = `${row}-${col}`
        const stone = state.board[row][col]
        const isLastMove = lastMove && lastMove.row === row && lastMove.col === col

        points.push({
          key,
          row,
          col,
          style: `left: ${this.positionPixel(col, layout)}px; top: ${this.positionPixel(row, layout)}px;`,
          star: STAR_POINTS.has(key),
          lastMove: Boolean(isLastMove),
          win: winKeys.has(key),
          stone
        })
      }
    }

    return points
  },

  buildGridLines(size, layout = this.getBoardLayout(size)) {
    const lines = []

    for (let index = 0; index < size; index += 1) {
      const pixel = this.linePixel(index, layout)
      lines.push({
        key: index,
        horizontalStyle: `top: ${pixel}px;`,
        verticalStyle: `left: ${pixel}px;`
      })
    }

    return lines
  },

  getBoardLayout(size) {
    const windowWidth = this.getWindowWidth()
    const targetGridPixelSize = windowWidth * 630 / 750
    const cellPixel = Math.max(12, Math.round(targetGridPixelSize / (size - 1)))
    const lineEndPixel = cellPixel * (size - 1)
    const gridPixelSize = lineEndPixel + 1

    return {
      cellPixel,
      gridPixelSize,
      boardGridStyle: `width: ${gridPixelSize}px; height: ${gridPixelSize}px;`
    }
  },

  getWindowWidth() {
    if (typeof wx !== 'undefined') {
      if (typeof wx.getWindowInfo === 'function') {
        const info = wx.getWindowInfo()
        if (info && info.windowWidth) {
          return info.windowWidth
        }
      }

      if (typeof wx.getSystemInfoSync === 'function') {
        const info = wx.getSystemInfoSync()
        if (info && info.windowWidth) {
          return info.windowWidth
        }
      }
    }

    return 375
  },

  linePixel(index, layout) {
    return index * layout.cellPixel
  },

  positionPixel(index, layout) {
    return this.linePixel(index, layout) + 0.5
  }
})
