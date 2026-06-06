const games = [
  {
    id: 'xiangqi',
    name: '中国象棋',
    subtitle: '本地双人 / 人机',
    status: '可玩',
    desc: '经典九宫河界，支持本地双人、人机对战和房间预览。',
    tone: 'red',
    pieces: ['将', '帅'],
    path: '/pages/xiangqi/index',
    playable: true,
    aiPlayable: true
  },
  {
    id: 'weiqi',
    name: '围棋',
    subtitle: '本地双人 / 人机',
    status: '可玩',
    desc: '19 路棋盘，支持提子、禁入点、打劫和本地 AI。',
    tone: 'gold',
    pieces: ['●', '○'],
    path: '/pages/weiqi/index',
    playable: true,
    aiPlayable: true
  },
  {
    id: 'gomoku',
    name: '五子棋',
    subtitle: '本地双人 / 人机',
    status: '可玩',
    desc: '15 路棋盘，黑先落子，任一方向五子连珠即胜。',
    tone: 'wood',
    pieces: ['●', '○'],
    path: '/pages/gomoku/index',
    playable: true,
    aiPlayable: true
  }
]

Page({
  data: {
    games
  },

  startLocal(event) {
    const game = this.findGame(event.currentTarget.dataset.id)
    if (!game) {
      return
    }

    if (!game.playable) {
      this.showPending(game)
      return
    }

    wx.navigateTo({
      url: game.path
    })
  },

  startAi(event) {
    const game = this.findGame(event.currentTarget.dataset.id)
    if (!game) {
      return
    }

    if (!game.aiPlayable && game.id !== 'xiangqi') {
      this.showPending(game)
      return
    }

    wx.navigateTo({
      url: `/pages/ai/index?game=${game.id}`
    })
  },

  createRoom(event) {
    const game = this.findGame(event.currentTarget.dataset.id)
    if (!game) {
      return
    }

    wx.navigateTo({
      url: `/pages/room/index?game=${game.id}&mode=create`
    })
  },

  joinRoom(event) {
    const game = this.findGame(event.currentTarget.dataset.id)
    if (!game) {
      return
    }

    wx.navigateTo({
      url: `/pages/room/index?game=${game.id}&mode=join`
    })
  },

  findGame(id) {
    return games.find(game => game.id === id)
  },

  showPending(game) {
    wx.showToast({
      title: `${game.name}正在排期`,
      icon: 'none'
    })
  }
})
