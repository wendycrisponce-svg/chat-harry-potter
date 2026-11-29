# Mensajes y bot (Integrante 6 - Lara)

## Archivos

```
backend/
├── models/Mensaje.js                  Modelo de mensaje (Mongoose)
├── controllers/mensajesController.js  Lógica de cada ruta
├── routes/mensajesRoutes.js           Rutas de /api/mensajes
└── bot/
    ├── bot.js                         Función que elige la respuesta por palabra clave
    └── respuestasPersonajes.js        Palabras clave y respuestas de los 8 personajes
```

## Cómo se enchufa al servidor (Integrante 4)

Necesita `express` y `mongoose`. En el archivo del servidor, después de `app.use(express.json())`:

```js
app.use("/api/mensajes", require("./routes/mensajesRoutes"));
```

Opcional en `.env`: `BOT_DEMORA_MS=1500` (cuánto tarda el personaje en contestar; por defecto 1500).

## Qué necesito del modelo Contacto (Integrante 5)

- Que se registre con el nombre **`Contacto`**: `mongoose.model("Contacto", ...)`.
- Que tenga el campo **`nombre`** con el nombre del personaje ("Severus Snape", "Lord Voldemort", etc.). Con eso el bot sabe quién responde.
- Para `GET /api/contactos`, el último mensaje y los no leídos salen de:

```js
const Mensaje = require("../models/Mensaje");
const { ultimoMensaje, mensajesNoLeidos } = await Mensaje.resumenDeContacto(contacto._id);
```

## Rutas

| Método | Ruta | Body | Devuelve |
|---|---|---|---|
| GET | `/api/mensajes/:contactoId` | — | Array de mensajes, del más viejo al más nuevo |
| POST | `/api/mensajes` | `{ contacto, texto }` | El mensaje guardado (201). La respuesta del personaje se crea ~1,5 s después |
| PUT | `/api/mensajes/leer/:contactoId` | — | `{ actualizados }` |
| PUT | `/api/mensajes/:id/reaccion` | `{ reaccion }` (❤️ 👍 😂 😢 😮, o `null` para quitarla) | El mensaje actualizado |
| DELETE | `/api/mensajes/:id` | — | El mensaje con `eliminado: true` (no se borra de la base) |
| GET | `/api/mensajes/opciones/:contactoId` | — | Preguntas sugeridas del personaje, para mostrarlas como botones |

Campos de cada mensaje: `_id`, `contacto`, `autor` (`"usuario"` / `"contacto"`), `texto`, `fecha`, `estado` (`enviado` / `entregado` / `leido`), `reaccion`, `eliminado`.

Errores: `{ mensaje: "..." }` con código 400 (datos inválidos), 404 (no existe) o 500.

## Cómo funciona el bot

1. Se normaliza el texto (minúsculas, sin tildes ni signos).
2. Si contiene una palabra clave del personaje, responde esa opción. Si coinciden varias, gana la más específica (la más larga).
3. Si solo es un saludo ("hola", "buenas"...), responde el saludo del personaje.
4. Si no entiende, lo dice con su estilo y lista las opciones disponibles.

Para agregar o cambiar respuestas, solo hay que editar `bot/respuestasPersonajes.js`.
