const xiangqi = require('../../utils/xiangqi')
const xiangqiAi = require('../../utils/xiangqi-ai')

const PLAYER_COLOR_BY_SEAT = ['red', 'black']
const DIFFICULTY_TEXT = {
  low: '低级 AI',
  medium: '中级 AI',
  high: '高级 AI'
}

const MARKER_POINTS = new Set([
  '2-1',
  '2-7',
  '3-0',
  '3-2',
  '3-4',
  '3-6',
  '3-8',
  '6-0',
  '6-2',
  '6-4',
  '6-6',
  '6-8',
  '7-1',
  '7-7'
])

function cloneMoveMarker(move) {
  if (!move) {
    return null
  }
  return {
    from: { ...move.from },
    to: { ...move.to }
  }
}

Page({
  data: {
    points: [],
    turn: 'red',
    turnLabel: '红方',
    statusText: '红方行棋',
    checkText: '',
    gameOver: false,
    canUndo: false,
    isRoomMode: false,
    isAiMode: false,
    roomId: '',
    playerColor: 'red',
    aiColor: 'black',
    aiDifficulty: 'medium',
    aiDifficultyLabel: '中级 AI',
    aiThinking: false,
    playerSideLabel: '红方',
    canControlTurn: true,
    controlHintText: '本地双人模式',
    modeTagText: '本地',
    lastMove: null,
    historyText: []
  },

  onLoad(options = {}) {
    this.undoStack = []
    this.setupRoomContext(options)
    this.restart()
  },

  onUnload() {
    this.clearAiTimer()
  },

  setupRoomContext(options) {
    const isAiMode = options.mode === 'ai'
    const isRoomMode = !isAiMode && (options.mode === 'room-preview' || Boolean(options.roomId))
    const seatIndex = Number(options.seat) === 1 ? 1 : 0
    const playerColor = isAiMode
      ? (options.player === 'black' ? 'black' : 'red')
      : PLAYER_COLOR_BY_SEAT[seatIndex]
    const aiColor = xiangqi.opposite(playerColor)
    const aiDifficulty = DIFFICULTY_TEXT[options.difficulty] ? options.difficulty : 'medium'
    const playerSideLabel = xiangqi.sideText(playerColor)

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
      canControlTurn: (!isRoomMode && !isAiMode) || playerColor === 'red',
      controlHintText: this.getControlHint({
        isRoomMode,
        isAiMode,
        turn: 'red',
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
      return turn === playerColor ? `轮到你（${playerSideLabel}）行棋` : `等待${xiangqi.sideText(turn)}行棋`
    }

    if (isRoomMode) {
      return turn === playerColor ? `轮到你（${playerSideLabel}）行棋` : `等待${xiangqi.sideText(turn)}行棋`
    }

    return '本地双人模式，双方可在同一设备轮流行棋'
  },

  restart() {
    this.undoStack = []
    this.clearAiTimer()
    const board = xiangqi.createInitialBoard()
    this.setGameState({
      board,
      turn: 'red',
      selected: null,
      legalTargets: [],
      historyText: [],
      gameOver: false,
      statusText: '红方行棋',
      lastMove: null
    })
  },

  undo() {
    if (this.data.aiThinking) {
      return
    }

    const undoStepCount = this.getUndoStepCount(this.data.turn)
    if (!undoStepCount) {
      return
    }

    let previous = null
    for (let i = 0; i < undoStepCount; i += 1) {
      previous = this.undoStack.pop()
    }

    this.setGameState({
      ...previous,
      selected: null,
      legalTargets: [],
      gameOver: false
    })
  },

  getUndoStepCount(turn) {
    if (!this.undoStack.length) {
      return 0
    }

    if (this.data.isAiMode && turn === this.data.playerColor) {
      return this.undoStack.length >= 2 ? 2 : 0
    }

    return 1
  },

  onPointTap(event) {
    if (this.data.gameOver) {
      return
    }

    if (this.data.aiThinking) {
      return
    }

    if (!this.canControlCurrentTurn()) {
      return
    }

    const row = Number(event.currentTarget.dataset.row)
    const col = Number(event.currentTarget.dataset.col)
    const board = this.board
    const piece = board[row][col]
    const selected = this.selected

    if (!selected) {
      if (piece && piece.color === this.data.turn) {
        this.selectPiece(row, col)
      }
      return
    }

    if (selected.row === row && selected.col === col) {
      this.setGameState({
        board,
        turn: this.data.turn,
        selected: null,
        legalTargets: [],
        historyText: this.data.historyText,
        gameOver: false
      })
      return
    }

    if (piece && piece.color === this.data.turn) {
      this.selectPiece(row, col)
      return
    }

    const isTarget = this.legalTargets.some(target => target.row === row && target.col === col)
    if (isTarget) {
      this.makeMove(selected, { row, col })
      return
    }

    this.setGameState({
      board,
      turn: this.data.turn,
      selected: null,
      legalTargets: [],
      historyText: this.data.historyText,
      gameOver: false
    })
  },

  canControlCurrentTurn() {
    if ((!this.data.isRoomMode && !this.data.isAiMode) || this.data.turn === this.data.playerColor) {
      return true
    }

    wx.showToast({
      title: this.data.isAiMode ? '等待软件行棋' : `等待${xiangqi.sideText(this.data.turn)}行棋`,
      icon: 'none'
    })
    return false
  },

  selectPiece(row, col) {
    const legalTargets = xiangqi.getPseudoMoves(this.board, row, col)
    this.setGameState({
      board: this.board,
      turn: this.data.turn,
      selected: { row, col },
      legalTargets,
      historyText: this.data.historyText,
      gameOver: false
    })
  },

  makeMove(from, to) {
    const movingPiece = this.board[from.row][from.col]
    const capturedPiece = this.board[to.row][to.col]
    const nextBoard = xiangqi.movePiece(this.board, from, to, this.data.turn)

    if (!nextBoard) {
      wx.showToast({
        title: xiangqi.isInCheck(this.board, this.data.turn) ? '被将军时必须应将' : '这步会让己方被将军',
        icon: 'none'
      })
      return
    }

    this.undoStack.push({
      board: xiangqi.cloneBoard(this.board),
      turn: this.data.turn,
      historyText: this.data.historyText.slice(),
      statusText: this.data.statusText,
      lastMove: cloneMoveMarker(this.lastMove)
    })

    const nextTurn = xiangqi.opposite(this.data.turn)
    const historyText = [
      xiangqi.describeMove(movingPiece, from, to, capturedPiece),
      ...this.data.historyText
    ].slice(0, 24)
    const gameResult = this.getGameResult(nextBoard, nextTurn)

    this.setGameState({
      board: nextBoard,
      turn: nextTurn,
      selected: null,
      legalTargets: [],
      historyText,
      gameOver: gameResult.gameOver,
      statusText: gameResult.statusText,
      lastMove: { from, to }
    })
  },

  getGameResult(board, turn) {
    const winner = xiangqi.opposite(turn)
    const general = xiangqi.findGeneral(board, turn)
    if (!general) {
      return {
        gameOver: true,
        statusText: `${xiangqi.sideText(winner)}获胜`
      }
    }

    const inCheck = xiangqi.isInCheck(board, turn)
    const hasMove = xiangqi.getAllLegalMoves(board, turn).length > 0
    if (!hasMove) {
      return {
        gameOver: true,
        statusText: inCheck ? `${xiangqi.sideText(winner)}将死取胜` : `${xiangqi.sideText(winner)}困毙取胜`
      }
    }

    return {
      gameOver: false,
      statusText: `${xiangqi.sideText(turn)}行棋`
    }
  },

  setGameState(state) {
    const { board, turn, selected, legalTargets, gameOver } = state
    const historyText = Object.prototype.hasOwnProperty.call(state, 'historyText') ? state.historyText : this.data.historyText
    const statusText = Object.prototype.hasOwnProperty.call(state, 'statusText') ? state.statusText : this.data.statusText
    const lastMove = Object.prototype.hasOwnProperty.call(state, 'lastMove') ? state.lastMove : this.lastMove

    this.board = xiangqi.cloneBoard(board)
    this.selected = selected
    this.legalTargets = legalTargets || []
    this.lastMove = cloneMoveMarker(lastMove)

    const canControlTurn = (!this.data.isRoomMode && !this.data.isAiMode) || turn === this.data.playerColor
    const controlHintText = this.getControlHint({
      isRoomMode: this.data.isRoomMode,
      isAiMode: this.data.isAiMode,
      turn,
      playerColor: this.data.playerColor,
      aiColor: this.data.aiColor,
      playerSideLabel: this.data.playerSideLabel,
      aiDifficultyLabel: this.data.aiDifficultyLabel,
      aiThinking: this.data.aiThinking
    })

    const checkText = !gameOver && xiangqi.isInCheck(this.board, turn) ? '将军' : ''
    this.setData({
      points: this.buildPoints(this.board, selected, this.legalTargets, this.lastMove),
      turn,
      turnLabel: xiangqi.sideText(turn),
      statusText,
      checkText,
      gameOver,
      canUndo: this.getUndoStepCount(turn) > 0,
      canControlTurn,
      controlHintText,
      lastMove: this.lastMove,
      historyText
    })

    this.queueAiMoveIfNeeded(turn, gameOver)
  },

  queueAiMoveIfNeeded(turn, gameOver) {
    if (!this.data.isAiMode || gameOver || turn !== this.data.aiColor || this.aiTimer) {
      return
    }

    this.setData({
      aiThinking: true,
      canControlTurn: false,
      controlHintText: `${this.data.aiDifficultyLabel}思考中`
    })

    const delay = this.data.aiDifficulty === 'high' ? 900 : this.data.aiDifficulty === 'medium' ? 520 : 320
    this.aiTimer = setTimeout(() => {
      this.aiTimer = null
      this.makeAiMove()
    }, delay)
  },

  makeAiMove() {
    if (!this.data.isAiMode || this.data.gameOver || this.data.turn !== this.data.aiColor) {
      this.setData({ aiThinking: false })
      return
    }

    const move = xiangqiAi.getAiMove(this.board, this.data.aiColor, this.data.aiDifficulty)
    if (!move) {
      this.setData({ aiThinking: false })
      return
    }

    this.setData({ aiThinking: false })
    this.makeMove(move.from, move.to)
  },

  clearAiTimer() {
    if (this.aiTimer) {
      clearTimeout(this.aiTimer)
      this.aiTimer = null
    }
  },

  buildPoints(board, selected, legalTargets, lastMove) {
    const targetKeys = new Set(legalTargets.map(target => `${target.row}-${target.col}`))
    const points = []

    for (let row = 0; row < xiangqi.ROWS; row += 1) {
      for (let col = 0; col < xiangqi.COLS; col += 1) {
        const piece = board[row][col]
        const pointKey = `${row}-${col}`
        const isSelected = selected && selected.row === row && selected.col === col
        const isLastMoveFrom = lastMove && lastMove.from.row === row && lastMove.from.col === col
        const isLastMoveTo = lastMove && lastMove.to.row === row && lastMove.to.col === col
        const edgeClass = [
          row === 0 ? 'first-row' : '',
          row === xiangqi.ROWS - 1 ? 'last-row' : '',
          col === 0 ? 'first-col' : '',
          col === xiangqi.COLS - 1 ? 'last-col' : ''
        ].filter(Boolean).join(' ')
        const riverClass = col > 0 && col < xiangqi.COLS - 1 && row === 4
          ? 'river-top'
          : col > 0 && col < xiangqi.COLS - 1 && row === 5
            ? 'river-bottom'
            : ''

        points.push({
          key: pointKey,
          row,
          col,
          edgeClass,
          riverClass,
          marker: MARKER_POINTS.has(pointKey),
          markerClass: col === 0 ? 'right-only' : col === xiangqi.COLS - 1 ? 'left-only' : '',
          selected: Boolean(isSelected),
          lastMoveFrom: Boolean(isLastMoveFrom),
          lastMoveTo: Boolean(isLastMoveTo),
          target: targetKeys.has(pointKey),
          piece: piece ? {
            ...piece,
            text: xiangqi.pieceText(piece)
          } : null
        })
      }
    }

    return points
  }
})
