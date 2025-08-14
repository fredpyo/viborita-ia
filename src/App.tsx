import { useEffect, useMemo, useState } from 'react'
import Game3D from './Game3D'

type Screen = 'menu' | 'game' | 'game-cpu' | 'game-3d' | 'scores'

export type HighScore = {
  name: string
  score: number
  date: number
}

const HIGHSCORES_KEY = 'retroSnake.highscores'

function readHighScores(): HighScore[] {
  try {
    const raw = localStorage.getItem(HIGHSCORES_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((x: any) => typeof x?.name === 'string' && typeof x?.score === 'number' && typeof x?.date === 'number')
  } catch {
    return []
  }
}

function writeHighScores(list: HighScore[]) {
  localStorage.setItem(HIGHSCORES_KEY, JSON.stringify(list.slice(0, 10)))
}

function addHighScore(entry: HighScore) {
  const list = readHighScores()
  const updated = [...list, entry].sort((a, b) => b.score - a.score).slice(0, 10)
  writeHighScores(updated)
}

function useHighScores() {
  const [scores, setScores] = useState<HighScore[]>(() => readHighScores())
  const refresh = () => setScores(readHighScores())
  const add = (name: string, score: number) => {
    addHighScore({ name, score, date: Date.now() })
    refresh()
  }
  return { scores, add, refresh }
}

function Button({ children, onClick, className }: { children: React.ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={`px-4 py-2 border-2 border-[#0a140a] bg-[#b8e27e] hover:bg-[#c3eb8d] active:bg-[#a6d36c] text-[#0a140a] pixel-font ${className ?? ''}`}
    >
      {children}
    </button>
  )
}

function Menu({ onPlay, onPlayCpu, onScores, onPlay3D }: { onPlay: () => void; onPlayCpu: () => void; onScores: () => void; onPlay3D: () => void }) {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-[380px] max-w-[92vw] bg-[#0e1b0f] rounded-lg p-4 shadow-xl">
        <div className="nokia-screen rounded-md p-6">
          <div className="text-center mb-6">
            <div className="text-3xl font-bold pixel-font tracking-wider">SNAKE</div>
          </div>
          <div className="flex flex-col gap-3">
            <Button onClick={onPlay}>Jugar</Button>
            <Button onClick={onPlayCpu}>Jugar contra CPU</Button>
            <Button onClick={onPlay3D}>Jugar en 3D</Button>
            <Button onClick={onScores}>Puntajes</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

type GameOver = { score: number }

function Game({ onGameOver, vsCpu = false }: { onGameOver: (info: GameOver) => void; vsCpu?: boolean }) {
  const size = 20
  const cell = 16
  const canvasSize = size * cell

  const [tickMs, setTickMs] = useState<number>(140)
  const [running, setRunning] = useState<boolean>(true)
  const [scoreDisplay, setScoreDisplay] = useState<number>(0)

  const state = useMemo(() => {
    const start = { x: Math.floor(size / 2), y: Math.floor(size / 2) }
    const playerSnake = [start, { x: start.x - 1, y: start.y }, { x: start.x - 2, y: start.y }]
    const cpuStart = { x: size - 3, y: size - 3 }
    const cpuSnake = vsCpu ? [cpuStart, { x: cpuStart.x + 1, y: cpuStart.y }, { x: cpuStart.x + 2, y: cpuStart.y }] : undefined
    const apple = randomApple(size, playerSnake, cpuSnake ?? [])
    return {
      snake: playerSnake,
      dir: { x: 1, y: 0 },
      cpuSnake,
      cpuDir: cpuSnake ? { x: -1, y: 0 } : undefined,
      cpuGrow: 0,
      cpuAlive: Boolean(cpuSnake),
      apple,
      grow: 0,
      score: 0,
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useKeyControls(state, running, setRunning)
  useGameLoop(state, running, tickMs, size, onGameOver, setTickMs)

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="bg-[#0e1b0f] rounded-lg p-3 shadow-xl" style={{ width: canvasSize + 24 }}>
        <div className="nokia-screen rounded-md p-3">
          <div className="flex items-center justify-between mb-2 text-xs text-[#132413]">
            <Button className="text-xs" onClick={() => setRunning((v) => !v)}>{running ? 'Pausa' : 'Continuar'}</Button>
            <div className="font-bold">Puntaje: {scoreDisplay}</div>
            <div>Vel: {Math.max(1, Math.round(300 / tickMs))}</div>
          </div>
          <div className="flex items-center justify-center">
            <canvas id="snake-canvas" width={canvasSize} height={canvasSize} className="border-2 border-[#0a140a]" />
          </div>
          <div className="mt-2 text-center text-[10px] opacity-70">Flechas para mover</div>
        </div>
      </div>
    </div>
  )

  function randomApple(gridSize: number, snakeCells: Array<{x:number,y:number}>, cpuCells: Array<{x:number,y:number}>) {
    while (true) {
      const p = { x: Math.floor(Math.random() * gridSize), y: Math.floor(Math.random() * gridSize) }
      if (!snakeCells.some(seg => seg.x === p.x && seg.y === p.y) && !cpuCells.some(seg => seg.x === p.x && seg.y === p.y)) return p
    }
  }

  function useKeyControls(st: any, isRunning: boolean, setIsRunning: (v: boolean | ((v: boolean) => boolean)) => void) {
    useEffect(() => {
      const onKey = (e: KeyboardEvent) => {
        if (e.key === ' ' || e.key === 'Enter') {
          setIsRunning((v) => !v)
          return
        }
        if (!isRunning) return
        const k = e.key
        const d = st.dir
        if (k === 'ArrowUp' && d.y !== 1) st.dir = { x: 0, y: -1 }
        else if (k === 'ArrowDown' && d.y !== -1) st.dir = { x: 0, y: 1 }
        else if (k === 'ArrowLeft' && d.x !== 1) st.dir = { x: -1, y: 0 }
        else if (k === 'ArrowRight' && d.x !== -1) st.dir = { x: 1, y: 0 }
      }
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }, [isRunning, st, setIsRunning])
  }

  function useGameLoop(st: any, isRunning: boolean, stepMs: number, grid: number, onEnd: (info: GameOver) => void, setSpeed: (n: number) => void) {
    useEffect(() => {
      let raf = 0
      let acc = 0
      let last = performance.now()
      const canvas = document.getElementById('snake-canvas') as HTMLCanvasElement
      const ctx = canvas.getContext('2d')!

      const draw = () => {
        ctx.fillStyle = '#a5d36d'
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        ctx.fillStyle = '#8fbb5f'
        for (let i = 0; i < grid; i++) {
          for (let j = 0; j < grid; j++) {
            ctx.fillRect(i * cell, j * cell, 1, 1)
          }
        }
        // walls (visual)
        ctx.strokeStyle = '#0a140a'
        ctx.lineWidth = 4
        ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4)
        ctx.fillStyle = '#0a140a'
        ctx.fillRect(st.apple.x * cell, st.apple.y * cell, cell, cell)
        if (st.cpuSnake && st.cpuAlive) {
          st.cpuSnake.forEach((seg: any, idx: number) => {
            const shade = idx === 0 ? '#1a2f6b' : '#274a8a'
            ctx.fillStyle = shade
            ctx.fillRect(seg.x * cell, seg.y * cell, cell, cell)
          })
        }
        st.snake.forEach((seg: any, idx: number) => {
          const shade = idx === 0 ? '#0a140a' : '#132413'
          ctx.fillStyle = shade
          ctx.fillRect(seg.x * cell, seg.y * cell, cell, cell)
        })
      }

      const step = (now: number) => {
        const dt = now - last
        last = now
        acc += dt
        while (acc >= stepMs) {
          acc -= stepMs
          if (isRunning) advance()
        }
        draw()
        raf = requestAnimationFrame(step)
      }

      function advance() {
        const head = st.snake[0]
        const next = { x: head.x + st.dir.x, y: head.y + st.dir.y }
        let cpuNext: { x: number, y: number } | null = null
        if (st.cpuSnake && st.cpuAlive) {
          const cHead = st.cpuSnake[0]
          cpuNext = chooseCpuNext(cHead, st.cpuDir!, st.apple)
          if (!cpuNext || !isSafe(cpuNext)) {
            st.cpuAlive = false
            cpuNext = null
          }
        }
        if (next.x < 0 || next.y < 0 || next.x >= grid || next.y >= grid) {
          cancelAnimationFrame(raf)
          onEnd({ score: st.score })
          return
        }
        if (st.snake.some((s: any) => s.x === next.x && s.y === next.y)) {
          cancelAnimationFrame(raf)
          onEnd({ score: st.score })
          return
        }
        if (st.cpuSnake && st.cpuAlive && st.cpuSnake.some((s: any) => s.x === next.x && s.y === next.y)) {
          cancelAnimationFrame(raf)
          onEnd({ score: st.score })
          return
        }
        if (cpuNext && cpuNext.x === next.x && cpuNext.y === next.y) {
          cancelAnimationFrame(raf)
          onEnd({ score: st.score })
          return
        }
        if (cpuNext) {
          st.cpuSnake!.unshift(cpuNext)
          st.cpuDir = { x: cpuNext.x - st.cpuSnake![1].x, y: cpuNext.y - st.cpuSnake![1].y }
          if (st.apple.x === cpuNext.x && st.apple.y === cpuNext.y) {
            st.cpuGrow = (st.cpuGrow ?? 0) + 1
            st.apple = randomApple(grid, st.snake, st.cpuSnake!)
          } else {
            if (st.cpuGrow && st.cpuGrow > 0) st.cpuGrow -= 1
            else st.cpuSnake!.pop()
          }
        }
        st.snake.unshift(next)
        if (next.x === st.apple.x && next.y === st.apple.y) {
          st.score += 100
          setScoreDisplay(st.score)
          st.grow += 1
          if (st.score % 300 === 0) setSpeed(Math.max(80, stepMs - 10))
          st.apple = randomApple(grid, st.snake, st.cpuSnake ?? [])
        }
        if (st.grow > 0) st.grow -= 1
        else st.snake.pop()

        function isSafe(p: { x: number, y: number }) {
          if (p.x < 0 || p.y < 0 || p.x >= grid || p.y >= grid) return false
          if (st.snake.some((s: any) => s.x === p.x && s.y === p.y)) return false
          if (st.cpuSnake && st.cpuAlive && st.cpuSnake.some((s: any) => s.x === p.x && s.y === p.y)) return false
          return true
        }

        function chooseCpuNext(cHead: { x: number, y: number }, dir: { x: number, y: number }, apple: { x: number, y: number }) {
          const prioritized: Array<{ x: number, y: number }> = []
          const dx = apple.x - cHead.x
          const dy = apple.y - cHead.y
          const horiz = dx === 0 ? [] : dx > 0 ? [{ x: 1, y: 0 }] : [{ x: -1, y: 0 }]
          const vert = dy === 0 ? [] : dy > 0 ? [{ x: 0, y: 1 }] : [{ x: 0, y: -1 }]
          prioritized.push(...horiz, ...vert, { x: 0, y: 1 }, { x: 0, y: -1 }, { x: 1, y: 0 }, { x: -1, y: 0 })
          for (const d of prioritized) {
            if (d.x === -dir.x && d.y === -dir.y) continue
            const cand = { x: cHead.x + d.x, y: cHead.y + d.y }
            if (isSafe(cand)) return cand
          }
          return null
        }
      }

      raf = requestAnimationFrame(step)
      return () => cancelAnimationFrame(raf)
    }, [grid, isRunning, onEnd, setSpeed, st, stepMs])
  }
}

function Scores({ onBack, onPlayAgain }: { onBack?: () => void; onPlayAgain: () => void }) {
  const { scores } = useHighScores()
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-[420px] max-w-[95vw] bg-[#0e1b0f] rounded-lg p-4 shadow-xl">
        <div className="nokia-screen rounded-md p-5">
          <div className="text-center text-xl font-bold pixel-font mb-4">Puntajes</div>
          <div className="grid grid-cols-1 gap-2 mb-5 px-1">
            {scores.length === 0 && (
              <div className="text-center text-sm opacity-70">Sin registros</div>
            )}
            {scores.map((s, i) => (
              <div key={i} className="flex justify-between text-sm">
                <div className="opacity-80 w-6 text-right">{i + 1}.</div>
                <div className="flex-1 px-3 truncate">{s.name}</div>
                <div className="font-semibold">{s.score}</div>
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between">
            {onBack && <Button onClick={onBack}>Atrás</Button>}
            <div className="flex-1" />
            <Button onClick={onPlayAgain}>Jugar otra vez</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function GameOverScreen({ score, onSave, onSkip }: { score: number; onSave: (name: string) => void; onSkip: () => void }) {
  const [name, setName] = useState('')
  const qualifies = useMemo(() => {
    const list = readHighScores()
    if (list.length < 10) return true
    return score > list[list.length - 1].score
  }, [score])
  if (!qualifies) return null
  return (
    <div className="mt-3">
      <div className="text-sm mb-2">Nuevo puntaje alto! Guardá tu nombre:</div>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={12}
          className="px-2 py-1 border-2 border-[#0a140a] bg-[#b8e27e] text-[#0a140a] pixel-font w-40"
        />
        <Button onClick={() => name.trim() && onSave(name.trim())}>Guardar</Button>
        <Button onClick={onSkip}>Saltar</Button>
      </div>
    </div>
  )
}

export default function App() {
  const [screen, setScreen] = useState<Screen>('menu')
  const [lastScore, setLastScore] = useState<number | null>(null)
  const [currentVsCpu, setCurrentVsCpu] = useState<boolean | null>(null)
  const { add } = useHighScores()

  return (
    <div className="w-full h-screen flex items-center justify-center">
      {screen === 'menu' && (
        <Menu
          onPlay={() => { setCurrentVsCpu(false); setScreen('game') }}
          onPlayCpu={() => { setCurrentVsCpu(true); setScreen('game-cpu') }}
          onPlay3D={() => setScreen('game-3d' as Screen)}
          onScores={() => setScreen('scores')}
        />
      )}
      {screen === 'game' && (
        <Game
          onGameOver={({ score }) => {
            setLastScore(score)
            setCurrentVsCpu(false)
            setScreen('scores')
          }}
        />
      )}
      {screen === 'game-cpu' && (
        <Game
          vsCpu
          onGameOver={({ score }) => {
            setLastScore(score)
            setCurrentVsCpu(true)
            setScreen('scores')
          }}
        />
      )}
      {screen === 'scores' && (
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-[420px] max-w-[95vw] bg-[#0e1b0f] rounded-lg p-4 shadow-xl">
            <div className="nokia-screen rounded-md p-5">
              <div className="text-center text-xl font-bold pixel-font mb-3">Puntajes</div>
              {lastScore !== null && (
                <div className="text-center text-sm mb-3">Tu puntaje: <span className="font-bold">{lastScore}</span></div>
              )}
              {lastScore !== null && (
                <GameOverScreen
                  score={lastScore}
                  onSave={(name) => { add(name, lastScore); setLastScore(null) }}
                  onSkip={() => setLastScore(null)}
                />
              )}
              <Scores
                onBack={lastScore === null ? () => setScreen('menu') : undefined}
                onPlayAgain={() => {
                  setLastScore(null)
                  if (currentVsCpu) {
                    setScreen('game-cpu')
                  } else {
                    setScreen('game')
                  }
                }}
              />
            </div>
          </div>
        </div>
      )}

      {screen === ('game-3d' as Screen) && (
        <Game3D
          onGameOver={({ score }) => {
            setLastScore(score)
            setCurrentVsCpu(false)
            setScreen('scores')
          }}
        />
      )}
    </div>
  )
}
