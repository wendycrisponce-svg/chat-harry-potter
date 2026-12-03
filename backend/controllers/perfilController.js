const Perfil = require("../models/Perfil");

// =============================================
// OBTENER PERFIL
// =============================================
//
// GET /api/perfil
//
// Busca el perfil guardado en la base de datos
// y lo devuelve al frontend. Si no existe, lo
// crea con los valores por defecto del modelo.
//

const obtenerPerfil = async (req, res) => {
  try {
    let perfil = await Perfil.findOne().lean();

    if (!perfil) {
      const creado = await Perfil.create({});
      perfil = creado.toObject();
    }

    return res.status(200).json(perfil);
  } catch (error) {
    console.error("Error en obtenerPerfil:", error);

    return res.status(500).json({
      mensaje: "Error al obtener el perfil.",
      error: error.message,
    });
  }
};

// =============================================
// ACTUALIZAR PERFIL
// =============================================
//
// PUT /api/perfil
//
// Recibe los cambios enviados desde perfil.js
// y actualiza el perfil.
//
// Si todavía no existe un perfil,
// se crea automáticamente.
//

const actualizarPerfil = async (req, res) => {
  try {
    const perfil = await Perfil.findOneAndUpdate(
      {},
      req.body,
      {
        new: true,
        upsert: true,
        runValidators: true,
      }
    );

    return res.status(200).json(perfil);
  } catch (error) {
    console.error("Error en actualizarPerfil:", error);

    return res.status(500).json({
      mensaje: "Error al actualizar el perfil.",
      error: error.message,
    });
  }
};

// =============================================
// EXPORTACIONES
// =============================================

module.exports = {
  obtenerPerfil,
  actualizarPerfil,
};