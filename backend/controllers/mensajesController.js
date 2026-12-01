// controllers/mensajesController.js
// Integrante 6 - Lógica de las rutas de mensajes
//
// Rutas (ver routes/mensajesRoutes.js):
//   GET    /api/mensajes/opciones/:contactoId  -> preguntas sugeridas del personaje
//   GET    /api/mensajes/:contactoId           -> historial de la conversación
//   POST   /api/mensajes                       -> enviar mensaje (+ respuesta del bot)
//   PUT    /api/mensajes/leer/:contactoId      -> marcar como leídos
//   PUT    /api/mensajes/:id/reaccion          -> reaccionar con emoji
//   DELETE /api/mensajes/:id                   -> borrado lógico
//
// Los errores se responden como { mensaje: "..." }, que es lo que
// api.js del frontend muestra al usuario.

const mongoose = require("mongoose");
const Mensaje = require("../models/Mensaje");
const { REACCIONES_VALIDAS } = require("../models/Mensaje");
const { generarRespuesta, obtenerOpciones } = require("../bot/bot");

// Cuánto tarda el personaje en contestar (milisegundos).
// Mientras tanto el frontend muestra "escribiendo...".
// El frontend espera hasta 10 segundos, así que no conviene pasar de 5000.
const DEMORA_RESPUESTA_MS = Number(process.env.BOT_DEMORA_MS ?? 1500);

/* =========================================
   AYUDANTES
========================================= */

function responderError(res, status, mensaje) {
    return res.status(status).json({ mensaje });
}

// Busca el contacto en la base. El modelo Contacto lo crea el integrante 5;
// se busca por nombre para no depender de la ruta de su archivo.
// Devuelve: el contacto, null si no existe, o undefined si el modelo
// todavía no está registrado (en ese caso no se valida).
async function buscarContacto(contactoId) {
    const Contacto = mongoose.models.Contacto;

    if (!Contacto) {
        return undefined;
    }

    return Contacto.findById(contactoId).lean();
}

// Si el mensaje fue eliminado no se devuelve su texto original.
function paraEnviar(mensaje) {
    const datos = typeof mensaje.toObject === "function" ? mensaje.toObject() : mensaje;

    if (datos.eliminado) {
        return { ...datos, texto: "", reaccion: null };
    }

    return datos;
}

// Después de la demora: el personaje "lee" el mensaje del usuario
// y responde según las palabras clave.
function programarRespuestaBot(mensajeUsuario, contacto) {
    setTimeout(async () => {
        try {
            // Los tildes del mensaje del usuario pasan a azul (leído).
            await Mensaje.updateOne({ _id: mensajeUsuario._id }, { estado: "leido" });

            await Mensaje.create({
                contacto: mensajeUsuario.contacto,
                autor: "contacto",
                texto: generarRespuesta(contacto, mensajeUsuario.texto),
                estado: "entregado", // queda "no leído" hasta que el usuario abra el chat
            });
        } catch (error) {
            console.error("No se pudo generar la respuesta del bot:", error.message);
        }
    }, DEMORA_RESPUESTA_MS);
}

/* =========================================
   GET /api/mensajes/:contactoId
========================================= */

async function obtenerMensajes(req, res) {
    const { contactoId } = req.params;

    if (!mongoose.isValidObjectId(contactoId)) {
        return responderError(res, 400, "El ID del contacto no es válido.");
    }

    try {
        const mensajes = await Mensaje.find({ contacto: contactoId }).sort({ fecha: 1 }).lean();
        res.json(mensajes.map(paraEnviar));
    } catch (error) {
        responderError(res, 500, "No se pudieron obtener los mensajes.");
    }
}

/* =========================================
   GET /api/mensajes/opciones/:contactoId
   Preguntas sugeridas para mostrar como botones.
========================================= */

async function obtenerOpcionesContacto(req, res) {
    const { contactoId } = req.params;

    if (!mongoose.isValidObjectId(contactoId)) {
        return responderError(res, 400, "El ID del contacto no es válido.");
    }

    try {
        const contacto = await buscarContacto(contactoId);

        if (contacto === null) {
            return responderError(res, 404, "No existe ese contacto.");
        }

        res.json(obtenerOpciones(contacto));
    } catch (error) {
        responderError(res, 500, "No se pudieron obtener las opciones.");
    }
}

/* =========================================
   POST /api/mensajes
   Body: { contacto: "<id>", texto: "Hola" }
========================================= */

async function enviarMensaje(req, res) {
    const { contacto: contactoId, texto } = req.body || {};

    if (!mongoose.isValidObjectId(contactoId)) {
        return responderError(res, 400, "El ID del contacto no es válido.");
    }

    if (typeof texto !== "string" || texto.trim() === "") {
        return responderError(res, 400, "El mensaje no puede estar vacío.");
    }

    try {
        const contacto = await buscarContacto(contactoId);

        if (contacto === null) {
            return responderError(res, 404, "No existe ese contacto.");
        }

        const mensaje = await Mensaje.create({
            contacto: contactoId,
            autor: "usuario",
            texto: texto.trim(),
            estado: "enviado",
        });

        // Se responde enseguida; la respuesta del personaje llega después.
        res.status(201).json(paraEnviar(mensaje));

        programarRespuestaBot(mensaje, contacto);
    } catch (error) {
        if (error.name === "ValidationError") {
            return responderError(res, 400, Object.values(error.errors)[0].message);
        }
        responderError(res, 500, "No se pudo enviar el mensaje.");
    }
}

/* =========================================
   PUT /api/mensajes/leer/:contactoId
   Marca como leídos los mensajes del personaje.
========================================= */

async function marcarLeidos(req, res) {
    const { contactoId } = req.params;

    if (!mongoose.isValidObjectId(contactoId)) {
        return responderError(res, 400, "El ID del contacto no es válido.");
    }

    try {
        const resultado = await Mensaje.updateMany(
            { contacto: contactoId, autor: "contacto", estado: { $ne: "leido" } },
            { estado: "leido" },
        );

        res.json({ actualizados: resultado.modifiedCount });
    } catch (error) {
        responderError(res, 500, "No se pudieron marcar los mensajes como leídos.");
    }
}

/* =========================================
   PUT /api/mensajes/:id/reaccion
   Body: { reaccion: "❤️" }  (null o "" quita la reacción)
========================================= */

async function reaccionarMensaje(req, res) {
    const { id } = req.params;
    const reaccion = req.body?.reaccion || null;

    if (!mongoose.isValidObjectId(id)) {
        return responderError(res, 400, "El ID del mensaje no es válido.");
    }

    if (reaccion !== null && !REACCIONES_VALIDAS.includes(reaccion)) {
        return responderError(res, 400, `Reacción no válida. Opciones: ${REACCIONES_VALIDAS.join(" ")}`);
    }

    try {
        const mensaje = await Mensaje.findById(id);

        if (!mensaje) {
            return responderError(res, 404, "No existe ese mensaje.");
        }

        if (mensaje.eliminado) {
            return responderError(res, 400, "No se puede reaccionar a un mensaje eliminado.");
        }

        mensaje.reaccion = reaccion;
        await mensaje.save();

        res.json(paraEnviar(mensaje));
    } catch (error) {
        responderError(res, 500, "No se pudo guardar la reacción.");
    }
}

/* =========================================
   DELETE /api/mensajes/:id
   Borrado lógico: no se borra de la base, se marca eliminado: true.
========================================= */

async function eliminarMensaje(req, res) {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return responderError(res, 400, "El ID del mensaje no es válido.");
    }

    try {
        const mensaje = await Mensaje.findByIdAndUpdate(
            id,
            { eliminado: true, reaccion: null },
            { new: true },
        );

        if (!mensaje) {
            return responderError(res, 404, "No existe ese mensaje.");
        }

        res.json(paraEnviar(mensaje));
    } catch (error) {
        responderError(res, 500, "No se pudo eliminar el mensaje.");
    }
}

module.exports = {
    obtenerMensajes,
    obtenerOpcionesContacto,
    enviarMensaje,
    marcarLeidos,
    reaccionarMensaje,
    eliminarMensaje,
};
