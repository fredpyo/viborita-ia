import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls, StatsGl } from '@react-three/drei'
import { Suspense, useMemo, useRef, useState } from 'react'

const GRID = 20
const CELL = 0.5

function Snake3D({ onGameOver }: { onGameOver: (info: { score: number }) => void }) {
  const [snake, setSnake] = useState<Array<{x:number,y:number}>>(() => {
    const c = Math.floor(GRID/2)
    return [{x:c,y:c},{x:c-1,y:c},{x:c-2,y:c}]
  })
  const dirRef = useRef<{x:number,y:number}>({x:1,y:0})
  const appleRef = useRef<{x:number,y:number}>({x:Math.floor(Math.random()*GRID),y:Math.floor(Math.random()*GRID)})
  const accRef = useRef(0)
  const runningRef = useRef(true)
  const scoreRef = useRef(0)

  useFrame((_, delta) => {
    if (!runningRef.current) return
    accRef.current += delta
    if (accRef.current < 0.14) return
    accRef.current = 0
    setSnake(prev => {
      const head = prev[0]
      const next = { x: head.x + dirRef.current.x, y: head.y + dirRef.current.y }
      // wall collision -> end game
      if (next.x < 0 || next.y < 0 || next.x >= GRID || next.y >= GRID) {
        runningRef.current = false
        onGameOver({ score: scoreRef.current })
        return prev
      }
      // self collision -> end game
      if (prev.some(s => s.x===next.x && s.y===next.y)) {
        runningRef.current = false
        onGameOver({ score: scoreRef.current })
        return prev
      }
      const out = [next, ...prev]
      if (next.x === appleRef.current.x && next.y === appleRef.current.y) {
        // new apple
        while (true) {
          const p = { x: Math.floor(Math.random()*GRID), y: Math.floor(Math.random()*GRID) }
          if (!out.some(s => s.x===p.x && s.y===p.y)) { appleRef.current = p; break }
        }
        scoreRef.current += 100
        return out
      }
      out.pop()
      return out
    })
  })

  // keyboard
  useState(() => {
    const onKey = (e: KeyboardEvent) => {
      const d = dirRef.current
      if (e.key==='ArrowUp' && d.y!==1) dirRef.current={x:0,y:-1}
      else if (e.key==='ArrowDown' && d.y!==-1) dirRef.current={x:0,y:1}
      else if (e.key==='ArrowLeft' && d.x!==1) dirRef.current={x:-1,y:0}
      else if (e.key==='ArrowRight' && d.x!==-1) dirRef.current={x:1,y:0}
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const cubes = useMemo(() => snake.map((s, i) => (
    <mesh key={i} position={[(s.x-GRID/2)*CELL, 0, (s.y-GRID/2)*CELL]}>
      <boxGeometry args={[CELL, CELL, CELL]} />
      <meshStandardMaterial color={i===0? '#0a140a' : '#132413'} />
    </mesh>
  )), [snake])

  return (
    <group>
      {/* board */}
      <mesh position={[0, -CELL/2, 0]}>
        <boxGeometry args={[GRID*CELL, 0.05, GRID*CELL]} />
        <meshStandardMaterial color={'#a5d36d'} />
      </mesh>
      {/* walls */}
      <mesh position={[0, CELL/2, -(GRID*CELL/2)]}>
        <boxGeometry args={[GRID*CELL, CELL, CELL/2]} />
        <meshStandardMaterial color={'#0a140a'} />
      </mesh>
      <mesh position={[0, CELL/2, (GRID*CELL/2)]}>
        <boxGeometry args={[GRID*CELL, CELL, CELL/2]} />
        <meshStandardMaterial color={'#0a140a'} />
      </mesh>
      <mesh position={[-(GRID*CELL/2), CELL/2, 0]}>
        <boxGeometry args={[CELL/2, CELL, GRID*CELL]} />
        <meshStandardMaterial color={'#0a140a'} />
      </mesh>
      <mesh position={[(GRID*CELL/2), CELL/2, 0]}>
        <boxGeometry args={[CELL/2, CELL, GRID*CELL]} />
        <meshStandardMaterial color={'#0a140a'} />
      </mesh>
      {/* apple */}
      <mesh position={[(appleRef.current.x-GRID/2)*CELL, 0, (appleRef.current.y-GRID/2)*CELL]}>
        <sphereGeometry args={[CELL/2, 16, 16]} />
        <meshStandardMaterial color={'#0a140a'} />
      </mesh>
      {cubes}
    </group>
  )
}

export default function Game3D({ onGameOver }: { onGameOver: (info: { score: number }) => void }) {
  return (
    <div className="w-full h-full flex items-center justify-center">
      <div className="w-[720px] h-[520px] max-w-[98vw] bg-[#0e1b0f] rounded-lg p-3 shadow-xl">
        <div className="nokia-screen rounded-md p-2 w-full h-full">
          <Canvas camera={{ position: [0, 5, 6], fov: 50 }}>
            <ambientLight intensity={0.8} />
            <directionalLight position={[5, 10, 5]} intensity={1} />
            <Suspense fallback={null}>
              <Snake3D onGameOver={onGameOver} />
              <OrbitControls enablePan={false} target={[0,0,0]} />
              <StatsGl />
            </Suspense>
          </Canvas>
        </div>
      </div>
    </div>
  )
}
