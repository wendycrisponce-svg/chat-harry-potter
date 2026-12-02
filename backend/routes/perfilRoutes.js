// perfilRoutes.js
// Define las rutas HTTP relacionadas con el perfil.
//
// Este archivo solamente conecta cada endpoint
// con su controlador correspondiente.
//
// Ruta base:
// /api/perfil

const express = require("express");
const router = express.Router();

// =============================================
// CONTROLADORES
// =============================================

const {
  obtenerPerfil,
  actualizarPerfil,
} = require("../controllers/perfilController");

// =============================================
// OBTENER PERFIL
// =============================================
//
// GET /api/perfil
//
// Devuelve la información del perfil.

router.get("/", obtenerPerfil);

// =============================================
// ACTUALIZAR PERFIL
// =============================================
//
// PUT /api/perfil
//
// Recibe y procesa los cambios realizados
// por el usuario en perfil.html.

router.put("/", actualizarPerfil);

// =============================================
// EXPORTACIÓN DEL ROUTER
// =============================================
//
// Permite registrar estas rutas desde app.js,
// server.js o el archivo principal del backend.

module.exports = router;