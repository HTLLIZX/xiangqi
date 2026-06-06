const gameMap = {
  xiangqi: {
    id: 'xiangqi',
    name: '中国象棋',
    pieces: ['将', '帅'],
    playPath: '/pages/xiangqi/index',
    defaultColor: 'red',
    noteText: '当前高级使用 6 层本地搜索，会比上一版慢一些。它仍然不是职业引擎；若后续要接近职业水平，需要接入 Pikafish 等云端引擎。',
    sides: [
      {
        id: 'red',
        name: '我执红方',
        desc: '你先手，软件执黑。',
        piece: '帅'
      },
      {
        id: 'black',
        name: '我执黑方',
        desc: '软件先手，你后手应对。',
        piece: '将'
      }
    ]
  },
  weiqi: {
    id: 'weiqi',
    name: '围棋',
    pieces: ['●', '○'],
    playPath: '/pages/weiqi/index',
    defaultColor: 'black',
    noteText: '围棋 AI 是小程序内置启发式对手，会优先提子、连接和占据要点，不需要额外服务。',
    sides: [
      {
        id: 'black',
        name: '我执黑方',
        desc: '你先手，软件执白。',
        piece: '●'
      },
      {
        id: 'white',
        name: '我执白方',
        desc: '软件先手，你后手应对。',
        piece: '○'
      }
    ]
  },
  gomoku: {
    id: 'gomoku',
    name: '五子棋',
    pieces: ['●', '○'],
    playPath: '/pages/gomoku/index',
    defaultColor: 'black',
    noteText: '五子棋 AI 会优先成五、挡五，并根据连子形状选择落点。',
    sides: [
      {
        id: 'black',
        name: '我执黑方',
        desc: '你先手，软件执白。',
        piece: '●'
      },
      {
        id: 'white',
        name: '我执白方',
        desc: '软件先手，你后手应对。',
        piece: '○'
      }
    ]
  }
}

const difficulties = [
  {
    id: 'low',
    name: '低级',
    desc: '响应更快，招法更宽松，适合轻松练习。'
  },
  {
    id: 'medium',
    name: '中级',
    desc: '更重视攻防收益，速度和强度比较均衡。'
  },
  {
    id: 'high',
    name: '高级',
    desc: '思考更久，本地版本里尽量选择更强的落点。'
  }
]

Page({
  data: {
    game: gameMap.xiangqi,
    difficulties,
    sides: gameMap.xiangqi.sides,
    difficulty: 'medium',
    playerColor: gameMap.xiangqi.defaultColor,
    noteText: gameMap.xiangqi.noteText
  },

  onLoad(options = {}) {
    const game = gameMap[options.game] || gameMap.xiangqi
    this.setData({
      game,
      sides: game.sides,
      playerColor: game.defaultColor,
      noteText: game.noteText
    })
  },

  selectDifficulty(event) {
    this.setData({
      difficulty: event.currentTarget.dataset.id
    })
  },

  selectSide(event) {
    this.setData({
      playerColor: event.currentTarget.dataset.id
    })
  },

  startGame() {
    wx.navigateTo({
      url: `${this.data.game.playPath}?mode=ai&difficulty=${this.data.difficulty}&player=${this.data.playerColor}`
    })
  }
})
