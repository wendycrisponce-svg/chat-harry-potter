// models/Perfil.js

// Integrante 4 - Modelo de PERFIL
//
// Representa el perfil del usuario que inició sesión.
//
// Los nombres de los campos coinciden con los que utiliza
// sesion.js y perfil.js en el frontend:
//
// _id, nombre, descripcion, estado, fotoUrl

const mongoose = require("mongoose");

// Estados permitidos para el perfil.
// Deben coincidir con los utilizados en el frontend.

const ESTADOS_VALIDOS = [
  "disponible",
  "ocupado",
  "no molestar",
];

// =============================================
// ESQUEMA DEL PERFIL
// =============================================

const perfilSchema = new mongoose.Schema(
  {
    // Nombre visible del usuario.

    nombre: {
      type: String,
      required: [true, "El nombre es obligatorio."],
      trim: true,
      maxlength: [30, "El nombre no puede superar los 30 caracteres."],
      default: "Paloma Marlowe",
    },

    // Descripción o biografía breve.

    descripcion: {
      type: String,
      trim: true,
      default: "",
      maxlength: [100, "La descripción no puede superar los 100 caracteres."],
      default:   "Hola, soy nueva. Si tardo en responder es que estoy buscando el aula. Las escaleras no paran de moverse...",
    },

    // Estado actual mostrado en el perfil.

    estado: {
      type: String,
      enum: {
        values: ESTADOS_VALIDOS,
        message:
          "El estado debe ser disponible, ocupado o no molestar.",
      },
      default: "disponible",
    },

    // Ruta, URL o imagen codificada utilizada como foto.

    fotoUrl: {
      type: String,
      trim: true,
      default: "ChatApp/assets/foto-perfil-paloma.jpg",
    },
  },
  {
    // Agrega automáticamente:
    // createdAt
    // updatedAt

    timestamps: true,
  }
);

// =============================================
// EXPORTACIÓN DEL MODELO
// =============================================

const Perfil = mongoose.model("Perfil", perfilSchema);

module.exports = Perfil;
module.exports.ESTADOS_VALIDOS = ESTADOS_VALIDOS;