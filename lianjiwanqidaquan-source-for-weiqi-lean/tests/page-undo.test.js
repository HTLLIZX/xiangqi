const assert = require('node:assert')

function loadPage(pagePath) {
  const previousPage = global.Page
  const previousWx = global.wx
  let pageConfig = null

  try {
    global.Page = config => {
      pageConfig = config
    }
    global.wx = {
      showToast() {},
      showModal() {}
    }
    delete require.cache[require.resolve(pagePath)]
    require(pagePath)
  } finally {
    global.Page = previousPage
    global.wx = previousWx
  }

  return pageConfig
}

function createPage(config, data = {}) {
  return {
    ...config,
    data: {
      ...config.data,
      ...data
    },
    state: {
      gameOver: false
    },
    undoStack: []
  }
}

function assertUndoRules(pagePath) {
  const config = loadPage(pagePath)
  const page = createPage(config, {
    isAiMode: true,
    playerColor: 'black'
  })

  page.undoStack = [{ id: 'before-player' }, { id: 'before-ai' }]
  assert.strictEqual(page.getUndoStepCount('black'), 2)

  page.undoStack = [{ id: 'before-ai-opening' }]
  assert.strictEqual(page.getUndoStepCount('black'), 1)

  page.undoStack = [{ id: 'before-player' }, { id: 'before-ai' }]
  page.state.gameOver = true
  assert.strictEqual(page.getUndoStepCount('black'), 1)

  page.data.isAiMode = false
  page.state.gameOver = false
  page.undoStack = [{ id: 'one' }, { id: 'two' }]
  assert.strictEqual(page.getUndoStepCount('black'), 1)
}

assertUndoRules('../pages/weiqi/index.js')
assertUndoRules('../pages/gomoku/index.js')

console.log('page undo tests passed')
