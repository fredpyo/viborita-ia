# Viborita Retro (React + Tailwind + Vite)

Juego de serpiente retro inspirado en celulares de comienzos de los 2000. Implementado en React + TypeScript con Tailwind. Incluye modo clásico 2D y modo 3D experimental con React Three Fiber.

## Características

- Menú principal con:
  - Jugar (2D)
  - Jugar contra CPU (2D)
  - Jugar en 3D (experimental)
  - Puntajes
- Reglas del juego:
  - La serpiente se mueve en una grilla 20x20.
  - Come manzanas y suma +100 puntos por cada una.
  - Colisión con paredes o consigo misma termina la partida.
  - En modo vs CPU: la CPU controla otra serpiente (color distinto). Si la CPU muere, la partida continúa; si muere el jugador, termina.
- Pantalla de puntajes:
  - Guarda top 10 en `localStorage`.
  - Si el score entra en el top, permite ingresar nombre.
  - Botón “Jugar otra vez” respeta si estabas en single o vs CPU.
- HUD en 2D: botón de pausa, puntaje y velocidad ubicados por encima del tablero.
- Modo 3D:
  - Tablero y paredes visibles.
  - Finaliza al chocar pared o cuerpo, navega a puntajes y muestra el score.

## Cómo correr el proyecto

Requisitos: Node 20+ (o 22+), npm.

```bash
git clone https://github.com/fredpyo/viborita-ia.git
cd viborita-ia
npm install
npm run dev
```

Abrí `http://localhost:5173/` en tu navegador.

## Scripts útiles

- `npm run dev`: servidor de desarrollo (Vite)
- `npm run build`: compila a producción
- `npm run preview`: previsualiza el build
- `npm test`: corre la suite de tests (Vitest + Testing Library)

## Estructura relevante

- `src/App.tsx`: flujo principal (menú, juego 2D, puntajes)
- `src/Game3D.tsx`: versión 3D (React Three Fiber)
- `src/App.test.tsx`: pruebas de flujos principales
- `src/index.css`: configuración Tailwind y estilos base

## Notas técnicas

- Tailwind v4 con PostCSS (`@tailwindcss/postcss`).
- Tests con Vitest y React Testing Library. Se mockea `<canvas>` para JSDOM.
- La lógica del juego 2D usa `requestAnimationFrame` y canvas para render.

## Roadmap corto

- Mejoras visuales 3D (sombras suaves, materiales, animaciones).
- Fuente pixel auténtica y textura LCD opcional.
- Sonidos retro al comer/manzanar y al morir.
