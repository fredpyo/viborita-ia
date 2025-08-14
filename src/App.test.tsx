import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App'

describe('Snake Nokia Retro', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('muestra el menú inicial con Jugar y Puntajes', () => {
    render(<App />)
    expect(screen.getByText('Jugar')).toBeInTheDocument()
    expect(screen.getAllByText('Puntajes').length).toBeGreaterThan(0)
  })

  test('inicia el juego al presionar Jugar', async () => {
    render(<App />)
    await userEvent.click(screen.getByText('Jugar'))
    expect(document.querySelector('#snake-canvas')).toBeInTheDocument()
  })

  test('inicia el modo CPU al presionar Jugar contra CPU', async () => {
    render(<App />)
    await userEvent.click(screen.getByText('Jugar contra CPU'))
    expect(document.querySelector('#snake-canvas')).toBeInTheDocument()
  })

  test('al morir muestra pantalla de puntajes', async () => {
    render(<App />)
    await userEvent.click(screen.getByText('Jugar'))
    // establece dirección y espera a que avance hasta la pared
    await userEvent.keyboard('{ArrowLeft}')
    await new Promise((r) => setTimeout(r, 2200))
    expect(screen.getAllByText('Puntajes').length).toBeGreaterThan(0)
    expect(screen.getByText('Jugar otra vez')).toBeInTheDocument()
  })

  test('guardar puntaje alto si corresponde', async () => {
    render(<App />)
    await userEvent.click(screen.getByText('Jugar'))
    await userEvent.keyboard('{ArrowUp}')
    await new Promise((r) => setTimeout(r, 2200))
    const input = screen.queryByRole('textbox')
    if (input) {
      await userEvent.type(input, 'Tester')
      await userEvent.click(screen.getByText('Guardar'))
    }
    expect(screen.getByText('Jugar otra vez')).toBeInTheDocument()
  })
})
