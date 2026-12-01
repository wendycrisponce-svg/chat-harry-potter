// models/Mensaje.js
// Integrante 6 - Modelo de MENSAJE
//
// Cada documento es un mensaje de una conversación entre el usuario
// y uno de los personajes (contactos).
//
// Los nombres de los campos coinciden con los que lee el frontend
// (conversacion.js y acciones-mensaje.js), por eso no conviene cambiarlos:
//   _id, contacto, autor, texto, fecha, estado, reaccion, eliminado

const mongoose = require("mongoose");

// Las 5 reacciones que ofrece la barra de conversacion.html.
const REACCIONES_VALIDAS = ["❤️", "👍", "😂", "😢", "😮"];

const mensajeSchema = new mongoose.Schema({
    // Personaje con el que se habla. Referencia al modelo Contacto (Integrante 5).
    contacto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Contacto",
        required: [true, "El mensaje debe pertenecer a un contacto."],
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
        enum: ["enviado", "entregado", "leido"],
        default: "enviado",
    },

    // Emoji de reacción. null = sin reacción.
    reaccion: {
        type: String,
        enum: [...REACCIONES_VALIDAS, null],
        default: null,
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
});

// Para el integrante 5 (GET /api/contactos):
// devuelve el último mensaje y la cantidad de mensajes sin leer de un contacto,
// que es lo que index.js muestra en cada tarjeta.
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

    return { ultimoMensaje, mensajesNoLeidos };
};

const Mensaje = mongoose.model("Mensaje", mensajeSchema);

module.exports = Mensaje;
module.exports.REACCIONES_VALIDAS = REACCIONES_VALIDAS;
