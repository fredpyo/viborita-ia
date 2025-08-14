import '@testing-library/jest-dom'

// Canvas mocks for JSDOM
const MOCK_CTX: any = {
  lineWidth: 1,
  fillRect: () => {},
  strokeRect: () => {},
  clearRect: () => {},
  beginPath: () => {},
  moveTo: () => {},
  lineTo: () => {},
  stroke: () => {},
  fillText: () => {},
  drawImage: () => {},
  arc: () => {},
  closePath: () => {},
}
// Allow assigning styles without errors
Object.defineProperties(MOCK_CTX, {
  fillStyle: { set: () => {}, get: () => '#000' },
  strokeStyle: { set: () => {}, get: () => '#000' },
})

// Override only the getContext to return a mock
// JSDOM defines HTMLCanvasElement; modify its prototype method
;(HTMLCanvasElement.prototype as any).getContext = () => MOCK_CTX

// requestAnimationFrame polyfill for tests
if (!(globalThis as any).requestAnimationFrame) {
  ;(globalThis as any).requestAnimationFrame = (cb: FrameRequestCallback) => setTimeout(() => cb(Date.now()), 16) as unknown as number
  ;(globalThis as any).cancelAnimationFrame = (id: number) => clearTimeout(id)
}
