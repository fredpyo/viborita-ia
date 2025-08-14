import { useEffect, useMemo, useState } from 'react'

type Screen = 'menu' | 'game' | 'scores'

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

function Menu({ onPlay, onScores }: { onPlay: () => void; onScores: () => void }) {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-[380px] max-w-[92vw] bg-[#0e1b0f] rounded-lg p-4 shadow-xl">
        <div className="nokia-screen rounded-md p-6">
          <div className="text-center mb-6">
            <div className="text-3xl font-bold pixel-font tracking-wider">SNAKE</div>
            <div className="text-xs mt-1">NOKIA 2000</div>
          </div>
          <div className="flex flex-col gap-3">
            <Button onClick={onPlay}>Jugar</Button>
            <Button onClick={onScores}>Puntajes</Button>
          </div>
        </div>
      </div>
    </div>
  )
}

type GameOver = { score: number }

function Game({ onGameOver }: { onGameOver: (info: GameOver) => void }) {
  const size = 20
  const cell = 16
  const canvasSize = size * cell

  const [tickMs, setTickMs] = useState<number>(140)
  const [running, setRunning] = useState<boolean>(true)

  const state = useMemo(() => {
    const start = { x: Math.floor(size / 2), y: Math.floor(size / 2) }
    return {
      snake: [start, { x: start.x - 1, y: start.y }, { x: start.x - 2, y: start.y }],
      dir: { x: 1, y: 0 },
      apple: randomEmpty(start, size, [{ x: start.x - 1, y: start.y }, { x: start.x - 2, y: start.y }]),
      grow: 0,
      score: 0,
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useKeyControls(state, running, setRunning)
  useGameLoop(state, running, tickMs, size, onGameOver, setTickMs)

  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="bg-[#0e1b0f] rounded-lg p-3 shadow-xl" style={{ width: canvasSize + 24, height: canvasSize + 24 }}>
        <div className="nokia-screen rounded-md w-full h-full flex items-center justify-center relative">
          <div className="relative" style={{ width: canvasSize, height: canvasSize }}>
            <canvas id="snake-canvas" width={canvasSize} height={canvasSize} className="border-2 border-[#0a140a] absolute inset-0" />
            <div className="absolute top-1 left-1 text-xs">Puntaje: {state.score}</div>
            <div className="absolute top-1 right-1 text-xs">Vel: {Math.max(1, Math.round(300 / tickMs))}</div>
            <div className="absolute bottom-1 right-1 text-[10px] opacity-70">Flechas para mover</div>
            <div className="absolute bottom-1 left-1">
              <Button className="text-xs" onClick={() => setRunning((v) => !v)}>{running ? 'Pausa' : 'Continuar'}</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )

  function randomEmpty(start: { x: number, y: number }, s: number, tail: { x: number, y: number }[]) {
    // pick any cell not in snake
    while (true) {
      const p = { x: Math.floor(Math.random() * s), y: Math.floor(Math.random() * s) }
      if ([start, ...tail].every(seg => seg.x !== p.x || seg.y !== p.y)) return p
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
        st.snake.unshift(next)
        if (next.x === st.apple.x && next.y === st.apple.y) {
          st.score += 100
          st.grow += 1
          if (st.score % 300 === 0) setSpeed(Math.max(80, stepMs - 10))
          while (true) {
            const p = { x: Math.floor(Math.random() * grid), y: Math.floor(Math.random() * grid) }
            if (!st.snake.some((s: any) => s.x === p.x && s.y === p.y)) { st.apple = p; break }
          }
        }
        if (st.grow > 0) st.grow -= 1
        else st.snake.pop()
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
        <div className="nokia-screen rounded-md p-4">
          <div className="text-center text-xl font-bold pixel-font mb-3">Puntajes</div>
          <div className="grid grid-cols-1 gap-1 mb-4">
            {scores.length === 0 && (
              <div className="text-center text-sm opacity-70">Sin registros</div>
            )}
            {scores.map((s, i) => (
              <div key={i} className="flex justify-between text-sm">
                <div className="opacity-80">{i + 1}.</div>
                <div className="flex-1 px-2 truncate">{s.name}</div>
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
  const { add } = useHighScores()

  return (
    <div className="w-full h-screen flex items-center justify-center">
      {screen === 'menu' && (
        <Menu onPlay={() => setScreen('game')} onScores={() => setScreen('scores')} />
      )}
      {screen === 'game' && (
        <Game
          onGameOver={({ score }) => {
            setLastScore(score)
            setScreen('scores')
          }}
        />
      )}
      {screen === 'scores' && (
        <div className="w-full h-full flex items-center justify-center">
          <div className="w-[420px] max-w-[95vw] bg-[#0e1b0f] rounded-lg p-4 shadow-xl">
            <div className="nokia-screen rounded-md p-4">
              <div className="text-center text-xl font-bold pixel-font mb-2">Puntajes</div>
              {lastScore !== null && (
                <div className="text-center text-sm mb-2">Tu puntaje: <span className="font-bold">{lastScore}</span></div>
              )}
              {lastScore !== null && (
                <GameOverScreen
                  score={lastScore}
                  onSave={(name) => { add(name, lastScore); setLastScore(null) }}
                  onSkip={() => setLastScore(null)}
                />
              )}
              <Scores onBack={lastScore === null ? () => setScreen('menu') : undefined} onPlayAgain={() => { setLastScore(null); setScreen('game') }} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
