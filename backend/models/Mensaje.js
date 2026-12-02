// models/Mensaje.js
// Integrante 6 - Modelo de MENSAJE
//
// Cada documento es un mensaje de una conversación entre el usuario
// y uno de los personajes (contactos).
//
// Los nombres de los campos coinciden con los que lee el frontend
// (conversacion.js y acciones-mensaje.js), por eso no conviene cambiarlos:
//   _id, contacto, autor, texto, fecha, estado, reaccion, eliminado
//
// Campos agregados para los endpoints de actualización (el frontend los ignora):
//   usuario, reactable, actualizadoEn

const mongoose = require("mongoose");

// Las 5 reacciones que ofrece la barra de conversacion.html.
const REACCIONES_VALIDAS = ["❤️", "👍", "😂", "😢", "😮"];

// Estados posibles de un mensaje (los tildes del chat).
const ESTADOS_VALIDOS = ["enviado", "entregado", "leido"];

// Transiciones permitidas: el estado solo avanza, nunca retrocede.
// Se permite saltar de "enviado" a "leido" porque el bot ya lo hace
// (ver programarRespuestaBot en el controlador).
const TRANSICIONES_ESTADO = {
    enviado: ["entregado", "leido"],
    entregado: ["leido"],
    leido: [],
};

const mensajeSchema = new mongoose.Schema({
    // Personaje con el que se habla. Referencia al modelo Contacto (Integrante 5).
    contacto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Contacto",
        required: [true, "El mensaje debe pertenecer a un contacto."],
        index: true,
    },

    // Dueño de la conversación (usuario autenticado que la inició).
    // Es opcional porque el módulo de autenticación todavía no está integrado:
    // si el mensaje no tiene usuario, o la petición no trae usuario autenticado,
    // el controlador no valida permisos (ver tienePermiso en el controlador).
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Usuario",
        default: null,
        index: true,
    },

    // Quién escribió el mensaje:
    // "usuario"  -> lo escribimos nosotros desde el chat.
    // "contacto" -> lo respondió el personaje (bot).
    autor: {
        type: String,
        enum: ["usuario", "contacto"],
        required: true,
    },

    texto: {
        type: String,
        required: [true, "El mensaje no puede estar vacío."],
        trim: true,
        maxlength: [1000, "El mensaje no puede superar los 1000 caracteres."],
    },

    // Estado para los tildes (el CSS los dibuja según este valor):
    // "enviado"   ✓   -> se guardó en el servidor.
    // "entregado" ✓✓  -> le llegó al personaje.
    // "leido"     ✓✓ azul -> el personaje lo leyó / el usuario abrió el chat.
    estado: {
        type: String,
        enum: ESTADOS_VALIDOS,
        default: "enviado",
    },

    // Emoji de reacción. null = sin reacción.
    reaccion: {
        type: String,
        enum: [...REACCIONES_VALIDAS, null],
        default: null,
    },

    // Si es false, el mensaje no admite reacciones (el endpoint responde 400).
    // Por defecto todos los mensajes se pueden reaccionar, que es lo que
    // hacía el proyecto hasta ahora.
    reactable: {
        type: Boolean,
        default: true,
    },

    // Borrado lógico (soft delete): el mensaje no se borra de la base,
    // solo se marca y el frontend muestra "Mensaje eliminado".
    eliminado: {
        type: Boolean,
        default: false,
    },

    fecha: {
        type: Date,
        default: Date.now,
    },

    // Fecha de la última modificación (estado, reacción o eliminación).
    // Al crear el mensaje coincide con "fecha".
    actualizadoEn: {
        type: Date,
        default: Date.now,
    },
});

// Si el mensaje fue eliminado no se devuelve su texto original.
function ocultarSiEliminado(mensaje) {
    if (mensaje && mensaje.eliminado) {
        return { ...mensaje, texto: "", reaccion: null };
    }

    return mensaje;
}

// Para el integrante 5 (GET /api/contactos):
// devuelve el último mensaje y la cantidad de mensajes sin leer de un contacto,
// que es lo que index.js muestra en cada tarjeta.
// Si el último mensaje fue eliminado, se devuelve sin su texto.
//
//   const resumen = await Mensaje.resumenDeContacto(contacto._id);
//   // { ultimoMensaje: {...} | null, mensajesNoLeidos: 2 }
mensajeSchema.statics.resumenDeContacto = async function (contactoId) {
    const [ultimoMensaje, mensajesNoLeidos] = await Promise.all([
        this.findOne({ contacto: contactoId }).sort({ fecha: -1 }).lean(),
        this.countDocuments({
            contacto: contactoId,
            autor: "contacto",
            estado: { $ne: "leido" },
            eliminado: false,
        }),
    ]);

    return { ultimoMensaje: ocultarSiEliminado(ultimoMensaje), mensajesNoLeidos };
};

const Mensaje = mongoose.model("Mensaje", mensajeSchema);

module.exports = Mensaje;
module.exports.REACCIONES_VALIDAS = REACCIONES_VALIDAS;
module.exports.ESTADOS_VALIDOS = ESTADOS_VALIDOS;
module.exports.TRANSICIONES_ESTADO = TRANSICIONES_ESTADO;