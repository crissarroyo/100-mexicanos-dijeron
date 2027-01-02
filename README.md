# 100 mexicanos dijeron

Juego de preguntas por familias para jugar en grupo y en persona: una pantalla para la tele y los celulares como control. Foro, logo y personajes propios. Lleva música y efectos, sin voces.

- Celulares: https://crissarroyo.github.io/100-mexicanos-dijeron/
- Tele o computadora: https://crissarroyo.github.io/100-mexicanos-dijeron/tele.html
- Lo que se sube a `main` se publica solo en GitHub Pages.

## Cómo se juega

1. **Sala.** En la tele primero sale quién va a dirigir y luego el QR para que entren los demás. Cada quien escribe su nombre, escoge personaje y familia (rosa o turquesa). Quien dirige puede pasar gente de una a otra, revolver, ponerles nombre a las familias y agregar a quien no trae celular.
2. **Duelo.** Pasa una persona de cada familia. Contesta quien toque primero su botón. Quien diga la mejor respuesta decide si su familia juega o pasa. Si ninguna atina, pasa la siguiente pareja.
3. **Tablero.** La familia contesta por turnos. Con tres errores, la otra familia puede robar los puntos con una sola respuesta.
4. **Rondas.** La partida completa son cinco (x1, x1, x1, x2, x3) y la corta tres (x1, x2, x3). Si empatan, hay desempate.
5. **Dinero Rápido.** Dos personas de la familia ganadora contestan las mismas cinco preguntas contra reloj. Con 200 puntos ganan. La segunda no puede repetir respuestas.

**Contestar.** En voz alta o escribiendo en el celular. En voz alta, quien dirige toca la respuesta en su lista. Si la escriben, el juego dice a cuál se parece y quien dirige confirma con el botón grande; en el Dinero Rápido se califica sola y se puede corregir antes de revelar sus puntos.

**Revelar el Dinero Rápido.** Si dicen algo que no está en la lista, quien dirige toca «Otra respuesta» y pasa de inmediato a la siguiente, sin escribir nada con el reloj corriendo. Al revelar, cuando le toca a esa, sale un solo campo para escribir qué dijo; «Revelar» la escribe en la tele. También se puede revelar sin escribirla. Vale 0, a menos que se parezca a una de la lista y quien dirige le dé esos puntos. Cada una se revela en dos pasos, primero la respuesta y luego los puntos.

**Dirigir.** Hace falta la clave de 4 números que enseña la tele. Quien dirige ve las respuestas, lee la chuleta y lleva todo con un botón grande. «Deshacer lo último» regresa hasta doce pasos.

## Las preguntas

- Son 200, con unas 1,180 respuestas; 146 sirven también para el Dinero Rápido. Una partida completa usa unas diez.
- **Los puntos son estimados**: más o menos cuántos de cada cien dirían eso. No salen de una encuesta real.
- Se escriben en `taller/preguntas-*.txt`, un renglón por pregunta: `*Pregunta|Respuesta 34:otra forma,otra|Respuesta 20`. El asterisco es para el Dinero Rápido. De 5 a 6 respuestas, que ninguna se pueda confundir con otra, y hasta 100 puntos en total.
- `python taller/preguntas.py` las revisa y arma `preguntas.js`, que solo carga el aparato de quien dirige.
- Primero salen las que no se han visto en el aparato de quien dirige y luego las que salieron hace más tiempo.

## Archivos

- `config.js`: conexión a Firebase, en `window.CONEX`. `database.rules.json`: reglas ya publicadas en el proyecto `mexicanos-dijeron-19786` (Realtime Database, plan gratuito, entrada anónima).
- `datos.js`: lo que comparten todos: `Q` lee el estado, `W` calcula el siguiente paso, `TMP` son los tiempos y `entiende` decide a qué respuesta se parece lo escrito.
- `app.js` y `estilo.css`: los celulares. `tele.js`: maneja la pantalla de la tele y la transmisión. `escena.js` y `tele.css`: lo que se ve en ella. `pantalla.html` es la misma tele para un Chromecast.
- `sonido.js` y `sonidos/`: música y efectos, los mismos de «Atínale al precio». La función `sonidos` de `escena.js` dice qué suena en cada momento. Las respuestas del tablero se escriben letra por letra y van borrando los puntos (`escribe` en `escena.js`) mientras suena `acierto`; los dos duran `TMP.letras`. Se apagan por separado en los botones de abajo de la tele.
- `monitos3d.js`: los personajes en 3D (three.js), empaquetados desde `taller/pagina/`. Sin 3D se dibujan con `foro/monitos.webp`.
- `foro/`: el foro dibujado. `foro.webp` y `mesas.webp` (lo que va delante de las personas), `rapido.webp`, `vacio.webp`, y `focos.json` con el lugar de cada foquito.
- `bot.html?n=7#CÓDIGO`: mete de 1 a 10 bots a la sala. Contestan solos mientras esa página siga abierta.
- `taller/foro.py` y `taller/figuras.py`: dibujan el foro en Blender (`python taller/foro.py foro salida.png fuente.ttf 32 2400`).

## La base de datos

Cada partida vive en `juegos/CÓDIGO` (4 letras) y a los 3 días sin uso ya nadie puede verla.

| Ruta | Qué guarda | Quién escribe |
| --- | --- | --- |
| `t`, `tv`, `org`, `pres` | Último movimiento, la tele, quién organiza y quién presenta | La tele y quien organiza |
| `cfg/s`, `cfg/cer` | Ajustes en JSON (`r` rondas, `tf` reloj, `n` nombres) y entrada cerrada | Quien organiza |
| `gente/ID` | `n` nombre, `a` personaje de 0 a 99, `e` familia (0 o 1), `u`, `t` | Cada quien el suyo; la familia, también quien presenta |
| `juego` | `x` paso, `t` hora, `s` estado en JSON | Quien dirige |
| `resp/ID` | Lo que contesta cada quien en el paso `x` | Cada quien el suyo |

`juego/x` sube de uno en uno, así que un toque repetido nunca cumple dos pasos. El primer botón del duelo lo decide la hora de la base, no la de cada celular.

## Cuidados

- Los nombres de los invitados van solo en la base del juego, nunca en este repositorio.
- Nada de esto tiene costo; no se cambia el plan de Firebase.
- Con cada versión hay que subir el número en `version.txt` y en los `?v=` de los archivos.
