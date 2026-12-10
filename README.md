# ⚔️ Grieta de los Vientos — MOBA en el navegador

MOBA 5v5 estilo "LoL" que corre entero en el navegador (PC y celular) y se juega **online con amigos** sin servidor propio: la conexión es **P2P por WebRTC** (PeerJS). Todo el arte es procedural y los campeones, nombres y objetos son **originales** (no usa nada de Riot).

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
- Vite + TypeScript, canvas 2D, sin motor. `src/sim.ts` (simulación), `src/game.ts` (render, HUD, controles), `src/net.ts` (red), `src/main.ts` (menú y sala), `src/data.ts` (campeones, objetos, mapa).
- **Anfitrión autoritativo**: el que crea la sala simula a 20 ticks/s; los demás mandan solo comandos y reciben instantáneas a ~20 Hz que se interpolan.
- Señalización con el broker público gratuito de PeerJS (`0.peerjs.com`); los datos del juego van directo entre navegadores.

## Limitaciones conocidas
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
`test.mjs` es la prueba automática con Playwright (`?prueba=bc` usa un transporte local por BroadcastChannel solo para tests, con el mismo protocolo que PeerJS).
