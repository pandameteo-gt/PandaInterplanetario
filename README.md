# Cosmo Explorer

Viaja con Pandita por el sistema solar en 3D. Un proyecto de MeteoPanda, hermano de [CosmoPanda](https://pandameteo-gt.github.io/CosmoPanda/).

- Despegue desde Guatemala y mapa del sistema solar con los planetas en su posición real para la fecha elegida
- Doce mundos para girar y acercar: el Sol, los ocho planetas, la Luna y dos planetas enanos (Ceres y Plutón)
- Explorador automático del Sol a Plutón, con distancias desde la Tierra en UA, kilómetros y tiempo de la luz
- Una misión en cada mundo, datos con fuentes, tu peso en libras o kilos y un pasaporte con sellos y estrellas (se guarda en el dispositivo)
- Sonidos: despegue, motor, llegadas, misiones y un ambiente distinto en cada mundo, con botón para silenciar
- «Escala real», para ver lo vacío que es el espacio

## Cómo está hecho

Página estática, sin compilación. Para probarla en tu computadora:

```bash
python3 -m http.server 8000
```

- `inicio.js`: carga con avance real
- `datos.js`: textos, datos y misiones de cada mundo
- `hechos.js`: datos comprobados de cada mundo, con sus fuentes
- `escena.js`: planetas, anillos, estrellas y la nave
- `sonido.js`: todos los sonidos, creados con Web Audio (sin grabaciones)
- `app.js`: mapa, viajes, misiones, pasaporte y controles

## Créditos

Creado por Joel Ixcamparij · MeteoPanda · Guatemala, 2026.

Mapas de [Solar System Scope](https://www.solarsystemscope.com/textures/) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), modificados), cálculos de [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT), estrellas de [D3-Celestial](https://github.com/ofrohn/d3-celestial) (BSD) y 3D con [three.js](https://threejs.org/) (MIT). Detalles en `LICENSES.txt`.
