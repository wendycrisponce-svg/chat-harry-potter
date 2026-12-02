// controllers/mensajesController.js
// Integrante 6 - Lógica de las rutas de mensajes
//
// Rutas (ver routes/mensajesRoutes.js):
//   GET    /api/mensajes/opciones/:contactoId  -> preguntas sugeridas del personaje
//   GET    /api/mensajes/:contactoId           -> historial de la conversación
//   POST   /api/mensajes                       -> enviar mensaje (+ respuesta del bot)
//   PUT    /api/mensajes/leer/:contactoId      -> marcar como leídos (toda la conversación)
//   PUT    /api/mensajes/leidos                -> marcar como leídos (uno o varios por ID)
//   PUT    /api/mensajes/:id/estado            -> cambiar el estado de un mensaje
//   PUT    /api/mensajes/:id/reaccion          -> reaccionar con emoji
//   DELETE /api/mensajes/:id                   -> borrado lógico
//
// Los errores se responden como { mensaje: "..." }, que es lo que
// api.js del frontend muestra al usuario.
// Códigos: 400 (datos inválidos), 403 (sin permiso), 404 (no existe), 500.

const mongoose = require("mongoose");
const Mensaje = require("../models/Mensaje");
const {
    REACCIONES_VALIDAS,
    ESTADOS_VALIDOS,
    TRANSICIONES_ESTADO,
} = require("../models/Mensaje");
const { generarRespuesta, obtenerOpciones } = require("../bot/bot");

// Cuánto tarda el personaje en contestar (milisegundos).
// Mientras tanto el frontend muestra "escribiendo...".
// El frontend espera hasta 10 segundos, así que no conviene pasar de 5000.
const DEMORA_RESPUESTA_MS = Number(process.env.BOT_DEMORA_MS ?? 1500);

// Máximo de mensajes que se pueden marcar como leídos en un solo pedido.
const MAX_IDS_POR_PEDIDO = 100;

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

// Devuelve el ID del usuario autenticado, o null si no hay.
// La autenticación (integrantes de login/sesión) todavía no está integrada:
// se asume que el middleware de auth, cuando exista, deja el usuario en
// req.usuario (con _id o id). Mientras no exista, devuelve null y no se
// valida nada, igual que buscarContacto cuando falta el modelo Contacto.
function obtenerUsuarioId(req) {
    const id = req.usuario?._id ?? req.usuario?.id ?? null;

    if (id === null || !mongoose.isValidObjectId(id)) {
        return null;
    }

    return String(id);
}

// Un usuario puede modificar un mensaje si es suyo.
// No se valida (devuelve true) cuando no hay usuario autenticado
// o cuando el mensaje no tiene dueño registrado.
function tienePermiso(req, mensaje) {
    const usuarioId = obtenerUsuarioId(req);

    if (usuarioId === null || !mensaje.usuario) {
        return true;
    }

    return String(mensaje.usuario) === usuarioId;
}

// Filtro de Mongo equivalente a tienePermiso, para las operaciones masivas.
// Sin usuario autenticado no agrega ninguna condición.
function filtroDePermiso(req) {
    const usuarioId = obtenerUsuarioId(req);

    if (usuarioId === null) {
        return {};
    }

    return { $or: [{ usuario: null }, { usuario: usuarioId }] };
}

const MENSAJE_SIN_PERMISO = "No tenés permiso para modificar este mensaje.";

// Después de la demora: el personaje "lee" el mensaje del usuario
// y responde según las palabras clave.
function programarRespuestaBot(mensajeUsuario, contacto) {
    setTimeout(async () => {
        try {
            // Los tildes del mensaje del usuario pasan a azul (leído).
            await Mensaje.updateOne(
                { _id: mensajeUsuario._id },
                { estado: "leido", actualizadoEn: new Date() },
            );

            await Mensaje.create({
                contacto: mensajeUsuario.contacto,
                usuario: mensajeUsuario.usuario, // la respuesta queda en la misma conversación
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
            usuario: obtenerUsuarioId(req), // null mientras no haya autenticación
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
            {
                contacto: contactoId,
                autor: "contacto",
                estado: { $ne: "leido" },
                ...filtroDePermiso(req),
            },
            { estado: "leido", actualizadoEn: new Date() },
        );

        res.json({ actualizados: resultado.modifiedCount });
    } catch (error) {
        responderError(res, 500, "No se pudieron marcar los mensajes como leídos.");
    }
}

/* =========================================
   PUT /api/mensajes/leidos
   Body: { ids: ["<id>", "<id>"] }
   Marca como leídos uno o varios mensajes del personaje.
   Responde { actualizados } con los que realmente cambiaron
   (los que ya estaban leídos, eliminados o son del usuario no cuentan).
========================================= */

async function marcarLeidosPorIds(req, res) {
    const { ids } = req.body || {};

    if (!Array.isArray(ids) || ids.length === 0) {
        return responderError(res, 400, "Tenés que enviar una lista de IDs de mensajes.");
    }

    if (ids.length > MAX_IDS_POR_PEDIDO) {
        return responderError(
            res,
            400,
            `No se pueden marcar más de ${MAX_IDS_POR_PEDIDO} mensajes por pedido.`,
        );
    }

    if (!ids.every((id) => typeof id === "string" && mongoose.isValidObjectId(id))) {
        return responderError(res, 400, "Alguno de los IDs de mensaje no es válido.");
    }

    // Sin repetidos, para comparar bien contra lo que existe en la base.
    const idsUnicos = [...new Set(ids)];

    try {
        const existentes = await Mensaje.find({ _id: { $in: idsUnicos } })
            .select("usuario")
            .lean();

        if (existentes.length !== idsUnicos.length) {
            return responderError(res, 404, "Alguno de los mensajes no existe.");
        }

        if (!existentes.every((mensaje) => tienePermiso(req, mensaje))) {
            return responderError(res, 403, MENSAJE_SIN_PERMISO);
        }

        const resultado = await Mensaje.updateMany(
            {
                _id: { $in: idsUnicos },
                autor: "contacto",
                estado: { $ne: "leido" },
                eliminado: false,
            },
            { estado: "leido", actualizadoEn: new Date() },
        );

        res.json({ actualizados: resultado.modifiedCount });
    } catch (error) {
        responderError(res, 500, "No se pudieron marcar los mensajes como leídos.");
    }
}

/* =========================================
   PUT /api/mensajes/:id/estado
   Body: { estado: "entregado" }  (enviado | entregado | leido)
   El estado solo avanza: enviado -> entregado -> leido.
   Pedir el estado que ya tiene el mensaje no cambia nada (200).
========================================= */

async function cambiarEstado(req, res) {
    const { id } = req.params;
    const estado = req.body?.estado;

    if (!mongoose.isValidObjectId(id)) {
        return responderError(res, 400, "El ID del mensaje no es válido.");
    }

    if (typeof estado !== "string" || !ESTADOS_VALIDOS.includes(estado)) {
        return responderError(res, 400, `Estado no válido. Opciones: ${ESTADOS_VALIDOS.join(", ")}`);
    }

    try {
        const mensaje = await Mensaje.findById(id);

        if (!mensaje) {
            return responderError(res, 404, "No existe ese mensaje.");
        }

        if (!tienePermiso(req, mensaje)) {
            return responderError(res, 403, MENSAJE_SIN_PERMISO);
        }

        if (mensaje.eliminado) {
            return responderError(res, 400, "No se puede cambiar el estado de un mensaje eliminado.");
        }

        // Mismo estado: no hay nada que actualizar ni fecha que tocar.
        if (mensaje.estado === estado) {
            return res.json(paraEnviar(mensaje));
        }

        if (!TRANSICIONES_ESTADO[mensaje.estado].includes(estado)) {
            return responderError(
                res,
                400,
                `Transición no permitida: de "${mensaje.estado}" a "${estado}".`,
            );
        }

        mensaje.estado = estado;
        mensaje.actualizadoEn = new Date();
        await mensaje.save();

        res.json(paraEnviar(mensaje));
    } catch (error) {
        responderError(res, 500, "No se pudo cambiar el estado del mensaje.");
    }
}

/* =========================================
   PUT /api/mensajes/:id/reaccion
   Body: { reaccion: "❤️" }  (null o "" quita la reacción)
   Agrega, cambia o quita la reacción. Cada mensaje tiene una sola,
   así que no puede haber duplicados; repetir la misma no cambia nada.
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

        if (!tienePermiso(req, mensaje)) {
            return responderError(res, 403, MENSAJE_SIN_PERMISO);
        }

        if (mensaje.eliminado) {
            return responderError(res, 400, "No se puede reaccionar a un mensaje eliminado.");
        }

        if (!mensaje.reactable) {
            return responderError(res, 400, "Este mensaje no admite reacciones.");
        }

        // Misma reacción (o seguir sin reacción): no hay nada que actualizar.
        if ((mensaje.reaccion ?? null) === reaccion) {
            return res.json(paraEnviar(mensaje));
        }

        mensaje.reaccion = reaccion;
        mensaje.actualizadoEn = new Date();
        await mensaje.save();

        res.json(paraEnviar(mensaje));
    } catch (error) {
        responderError(res, 500, "No se pudo guardar la reacción.");
    }
}

/* =========================================
   DELETE /api/mensajes/:id
   Borrado lógico: no se borra de la base, se marca eliminado: true.
   Eliminar un mensaje ya eliminado no cambia nada (200).
========================================= */

async function eliminarMensaje(req, res) {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
        return responderError(res, 400, "El ID del mensaje no es válido.");
    }

    try {
        const mensaje = await Mensaje.findById(id);

        if (!mensaje) {
            return responderError(res, 404, "No existe ese mensaje.");
        }

        if (!tienePermiso(req, mensaje)) {
            return responderError(res, 403, MENSAJE_SIN_PERMISO);
        }

        if (!mensaje.eliminado) {
            mensaje.eliminado = true;
            mensaje.reaccion = null;
            mensaje.actualizadoEn = new Date();
            await mensaje.save();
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
    marcarLeidosPorIds,
    cambiarEstado,
    reaccionarMensaje,
    eliminarMensaje,
};