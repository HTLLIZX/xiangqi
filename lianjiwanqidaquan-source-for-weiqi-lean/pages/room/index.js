const gameMap = {
  xiangqi: {
    name: '中国象棋',
    status: '本地联机演示',
    desc: '当前已支持本地双人对局。房间页先搭好流程，下一步接云开发后即可跨设备同步。',
    playable: true,
    playPath: '/pages/xiangqi/index',
    seats: ['红方', '黑方'],
    pieces: ['将', '帅']
  },
  weiqi: {
    name: '围棋',
    status: '本地联机演示',
    desc: '当前已支持本地双人对局。房间页先搭好流程，下一步接云开发后即可跨设备同步。',
    playable: true,
    playPath: '/pages/weiqi/index',
    seats: ['黑方', '白方'],
    pieces: ['●', '○']
  },
  gomoku: {
    name: '五子棋',
    status: '本地联机演示',
    desc: '当前已支持本地双人对局。房间页先搭好流程，下一步接云开发后即可跨设备同步。',
    playable: true,
    playPath: '/pages/gomoku/index',
    seats: ['黑方', '白方'],
    pieces: ['●', '○']
  }
}

Page({
  data: {
    mode: 'create',
    modeText: '创建房间',
    gameId: 'xiangqi',
    game: gameMap.xiangqi,
    roomId: '',
    roomInput: '',
    selectedSeat: 0,
    players: [],
    copied: false
  },

  onLoad(options) {
    const gameId = gameMap[options.game] ? options.game : 'xiangqi'
    const mode = options.mode === 'join' ? 'join' : 'create'
    const game = gameMap[gameId]
    const roomId = mode === 'create' ? this.createRoomId() : (options.roomId || '')
    const selectedSeat = mode === 'join' ? 1 : 0

    this.setData({
      mode,
      modeText: mode === 'create' ? '创建房间' : '加入房间',
      gameId,
      game,
      roomId,
      roomInput: roomId,
      selectedSeat,
      players: this.buildPlayers(game, mode, selectedSeat)
    })

    if (mode === 'create') {
      this.saveLocalRoom(gameId, roomId, selectedSeat)
    }
  },

  createRoomId() {
    const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    let code = ''
    for (let i = 0; i < 6; i += 1) {
      code += alphabet[Math.floor(Math.random() * alphabet.length)]
    }
    return code
  },

  saveLocalRoom(gameId, roomId, seatIndex) {
    wx.setStorageSync(`room:${roomId}`, {
      roomId,
      gameId,
      seatIndex,
      createdAt: Date.now()
    })
  },

  buildPlayers(game, mode, selectedSeat) {
    return game.seats.map((seat, index) => ({
      seat,
      piece: game.pieces[index],
      joined: mode === 'create' ? index === selectedSeat : index !== selectedSeat,
      label: mode === 'create'
        ? (index === selectedSeat ? '我' : '等待加入')
        : (index === selectedSeat ? '我' : '房主')
    }))
  },

  selectSeat(event) {
    const selectedSeat = Number(event.currentTarget.dataset.index)
    this.setData({
      selectedSeat,
      players: this.buildPlayers(this.data.game, this.data.mode, selectedSeat)
    })

    if (this.data.roomId) {
      this.saveLocalRoom(this.data.gameId, this.data.roomId, selectedSeat)
    }
  },

  onRoomInput(event) {
    const roomInput = event.detail.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6)
    this.setData({ roomInput })
  },

  confirmJoin() {
    const roomId = this.data.roomInput.trim()
    if (roomId.length < 4) {
      wx.showToast({
        title: '请输入房间号',
        icon: 'none'
      })
      return
    }

    const storedRoom = wx.getStorageSync(`room:${roomId}`)
    if (storedRoom && storedRoom.gameId !== this.data.gameId) {
      wx.showToast({
        title: '房间棋类不匹配',
        icon: 'none'
      })
      return
    }

    const selectedSeat = storedRoom && storedRoom.seatIndex === 0 ? 1 : this.data.selectedSeat
    this.setData({
      roomId,
      selectedSeat,
      players: this.buildPlayers(this.data.game, 'join', selectedSeat)
    })
  },

  copyRoomId() {
    if (!this.data.roomId) {
      return
    }

    wx.setClipboardData({
      data: this.data.roomId,
      success: () => {
        this.setData({ copied: true })
      }
    })
  },

  startGame() {
    if (!this.data.game.playable) {
      wx.showModal({
        title: '暂未接入',
        content: `${this.data.game.name}规则还在排期中。当前可以先体验中国象棋本地双人。`,
        showCancel: false,
        confirmText: '知道了'
      })
      return
    }

    wx.navigateTo({
      url: `${this.data.game.playPath}?roomId=${this.data.roomId || 'LOCAL'}&seat=${this.data.selectedSeat}&mode=room-preview`
    })
  },

  onShareAppMessage() {
    return {
      title: `邀请你一起下${this.data.game.name}`,
      path: `/pages/room/index?game=${this.data.gameId}&mode=join&roomId=${this.data.roomId}`
    }
  }
})
