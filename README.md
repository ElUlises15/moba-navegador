# ⚔️ Grieta de los Vientos — MOBA en el navegador

MOBA 5v5 estilo "LoL" **en 3D (Three.js)** que corre entero en el navegador (PC y celular) y se juega **online con amigos** sin servidor propio: la conexión es **P2P por WebRTC** (PeerJS). Todos los modelos 3D son procedurales (hechos con primitivas en código, sin descargar assets) y los campeones, nombres y objetos son **originales** (no usa nada de Riot).

**Jugar:** https://elulises15.github.io/moba-navegador/

## Cómo crear una sala e invitar amigos
1. Entrá al link, poné tu nombre y tocá **Crear sala**.
2. Aparece un **código de 5 letras** y un link `…/?sala=CÓDIGO`. Tocá **Copiar link** o **Compartir** y mandáselo a tus amigos (WhatsApp, Discord, etc.).
3. Tus amigos abren el link (o escriben el código) y tocan **Unirse**.
4. Cada uno elige campeón; tocando un lugar libre te cambiás de equipo.
5. El anfitrión toca **Empezar partida**. Con «Completar con bots» activado, los lugares vacíos los llenan bots hasta el 5v5.

¿Solo? Usá **Práctica vs bots**.

Si alguien se desconecta, un bot toma su campeón; si vuelve a entrar con el mismo link y nombre, recupera el control (también se puede entrar a una partida empezada ocupando el lugar de un bot).

## Controles
**PC (teclado y mouse)**
| Acción | Tecla |
|---|---|
| Moverse / atacar | Clic derecho (mantener para seguir moviéndote) |
| Atacar moviéndose | A + clic izquierdo |
| Habilidades (al cursor) | Q W E R |
| Subir habilidad | Ctrl + Q/W/E/R o el botón «+» |
| Destello / Curar | D / F |
| Volver a la base | B (8 s, se cancela si te pegan o te movés) |
| Frenar | S |
| Tienda | P o botón 🛒 (solo en tu base o muerto) |
| Marcador | Tab (mantener) |
| Fijar/soltar cámara | Y (suelta: bordes de pantalla o clic en el minimapa) · Espacio centra |
| Minimapa | Clic izq.: mover cámara · Clic der.: caminar ahí |

**Celular** (mejor en horizontal, estilo Soul Knight): joystick virtual en la mitad izquierda; a la derecha botón grande de **ataque** (apunta solo, priorizando campeones y súbditos que podés rematar) y **Q W E R** alrededor: tocá para lanzar con apuntado automático o **arrastrá** para apuntar. «+» sobre cada botón para subirla. ⚡ Destello, 💚 Curar, 🏠 volver, 📊 marcador. Tocar el minimapa te hace caminar ahí.

## Gráficos 3D
- **Three.js / WebGL**, cámara en perspectiva inclinada ~56° que sigue a tu campeón (Espacio centra, Y la suelta, bordes de pantalla para desplazarla, **rueda del mouse = zoom**; en el celu zoom fijo).
- Terreno con líneas, río con **agua animada (shader)**, paredes de jungla con **árboles y rocas instanciados**, torres, inhibidores, nexos y fuentes en 3D (las torres quedan en escombros al caer).
- Luz direccional con **sombras** (ajustables), niebla atmosférica, cielo, y **niebla de guerra** que oscurece el terreno fuera de la visión de tu equipo.
- **Calidad gráfica** en el menú: *Bajo* (sin sombras, menos árboles, resolución 0,75×; por defecto en celulares), *Medio* (sombras 1024, por defecto en PC) y *Alto* (sombras 2048, antialiasing, hasta 2× de resolución).
- Barras de vida/maná con nivel y nombre flotando sobre cada unidad; números de daño y oro.
- El HUD (minimapa, tienda, marcador, feed, joystick y botones táctiles) sigue siendo HTML/canvas por encima del 3D.

### Campeones (modelos originales con más detalle)
Cada uno tiene esqueleto procedural (cadera, torso, cabeza, brazos y piernas articulados) con acentos del color de su equipo:
- **Ignea (maga):** túnica con falda, sombrero puntiagudo de ala ancha, bufanda, capa y báculo con orbe de fuego que late.
- **Vela (tiradora):** capucha verde, chaleco de cuero con bandolera, carcaj con flechas, arco curvo y capa.
- **Bronn (tanque):** cuerpo de piedra, hombreras de roca, casco con visera rúnica brillante, puños enormes y escudo redondo.
- **Nyra (asesina):** máscara con ojos violetas brillantes, orejas puntiagudas, dos hojas curvas con filo luminoso y bufanda.
- **Solenne (soporte):** vestido largo, cabello dorado, aureola flotante, alas que aletean y báculo con sol.

**Animaciones** (procedurales): reposo (respiración), correr (piernas/brazos y capa), ataque, lanzamiento de hechizo, muerte (caída), regreso a la base (flota con partículas). En el **lobby** ves tu campeón en 3D girando en un pedestal; también hay una vitrina: `?vitrina=ignea|vela|bronn|nyra|solenne&anim=idle|run|attack|cast|death|recall`.

**Efectos:** partículas y mallas por habilidad (bola de fuego con estela, columna de meteoros, anillos de onda, pilares de luz de curación/aurora, tajos violetas, flecha gigante), destello blanco al recibir daño, explosiones de torres.

**Súbditos y monstruos 3D animados:** soldados con casco y espada, magos con túnica y báculo, carros de asedio con ruedas y cañón, súper súbditos; lobos, cuervos que aletean, gólems de musgo, sapo, espíritus de escarcha e ígneo, **Draco del Río** (alas, cuello, cola, cuernos) y **Coloso del Abismo** (cuernos y brazos gigantes).

## Qué tiene
- Mapa de 3 líneas con río, jungla, paredes y pathfinding (A*).
- 2 bases con nexo, 2 torres de nexo, 3 inhibidores y 9 torres por equipo (orden de destrucción obligatorio). Las torres priorizan súbditos y cambian al campeón que ataca a un campeón aliado bajo torre; daño creciente contra campeones.
- Oleadas cada 30 s (cuerpo a cuerpo, magos, asedio cada 3 oleadas, súper súbditos si cae un inhibidor; el inhibidor reaparece a los 4 min).
- Oro por último golpe, oro pasivo, asesinatos/asistencias, XP compartida y niveles 1–18, puntos de habilidad (R en 6/11/16).
- 5 campeones originales: **Ignea** (maga), **Vela** (tiradora), **Bronn** (tanque), **Nyra** (asesina), **Solenne** (soporte), con 4 habilidades cada uno (proyectiles, áreas con retardo, dashes, saltos, escudos, curas, sigilo, aturdimientos, ralentizaciones, inmovilizaciones).
- Hechizos Destello y Curar, regreso a base, fuente que cura y castiga enemigos, tiempo de reaparición según nivel.
- Tienda con 15 objetos (venta al 70%).
- Jungla: 12 campamentos + Draco del Río (+6% de daño por acumulación al equipo) y Coloso del Abismo (beneficio de equipo 3 min), beneficios azul y rojo.
- Niebla de guerra, minimapa, marcador (KDA, súbditos, objetos), feed de asesinatos, números de daño, sonidos WebAudio.
- Bots que van a línea, rematan súbditos, usan habilidades, compran y vuelven a la base con poca vida.

## Arquitectura
- Vite + TypeScript + Three.js. `src/sim.ts` (simulación 2D autoritativa, sin cambios de reglas), `src/r3d.ts` (escena 3D, efectos, niebla, cámara, vitrina), `src/models.ts` (modelos y animaciones), `src/game.ts` (HUD, controles, raycast al suelo), `src/net.ts` (red), `src/main.ts` (menú y sala), `src/data.ts` (campeones, objetos, mapa).
- **Anfitrión autoritativo**: el que crea la sala simula a 20 ticks/s; los demás mandan solo comandos y reciben instantáneas a ~20 Hz que se interpolan.
- Señalización con el broker público gratuito de PeerJS (`0.peerjs.com`); los datos del juego van directo entre navegadores.

## Rendimiento
- Instancing para cientos de árboles/rocas, geometrías y materiales compartidos, sistema de partículas en un solo `Points`, límite de resolución por calidad.
- En la prueba automática (Chrome sin GPU, render por CPU con SwiftShader) corrió a ~10–12 fps en Medio; con GPU real se espera bastante más, pero **no se midió en hardware real**. En celulares de gama media usá *Bajo*.

## Limitaciones conocidas
- Sin LOD real por distancia (la cámara cercana hace que casi no haga falta); muchas unidades en pantalla pueden bajar los fps en celulares viejos.
- Las animaciones son procedurales (no hay esqueletos glTF ni mocap).
- **NAT / redes estrictas:** sin servidor TURN (los gratuitos confiables necesitan registro o son pagos), algunas redes no se conectan entre sí (NAT simétrico, ciertas redes de datos móviles o de oficina/facultad). Si falla, probá con otra red (por ej. wifi en vez de datos) o que sea anfitrión otra persona.
- El anfitrión simula todo: si cierra la pestaña se termina la partida para todos. Conviene que sea anfitrión la PC con mejor conexión. Con 10 humanos la subida del anfitrión ronda 0,5–1 Mbit/s.
- Sin predicción del lado del cliente: los invitados ven su movimiento con ~100 ms + su ping de demora.
- La niebla se calcula en cada cliente (técnicamente se podría hacer trampa).
- No hay arbustos, guardianes ni combinación de objetos; bots simples (no juegan jungla).
- El broker público de PeerJS puede caerse ocasionalmente; en ese caso no se pueden crear salas hasta que vuelva.

## Desarrollo
```
npm install
npm run dev      # servidor local
npm run build    # genera dist/
npm run deploy   # publica dist/ en la rama gh-pages
```
`test3d.mjs` (3D) y `test.mjs` son las pruebas automáticas con Playwright (`?prueba=bc` usa un transporte local por BroadcastChannel solo para tests, con el mismo protocolo que PeerJS).
