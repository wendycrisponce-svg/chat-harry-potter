// routes/mensajesRoutes.js
// Integrante 6 - Rutas de mensajes
//
// Se monta en el servidor (server.js / app.js) con:
//   app.use("/api/mensajes", require("./routes/mensajesRoutes"));
//
// IMPORTANTE: las rutas con texto fijo ("opciones", "leer", "leidos") van antes
// que las que usan un ID ("/:contactoId", "/:id/...") para que Express no
// las confunda con un ID.

const express = require("express");
const mensajes = require("../controllers/mensajesController");

const router = express.Router();

router.get("/opciones/:contactoId", mensajes.obtenerOpcionesContacto);
router.put("/leer/:contactoId", mensajes.marcarLeidos);
router.put("/leidos", mensajes.marcarLeidosPorIds);
router.get("/:contactoId", mensajes.obtenerMensajes);
router.post("/", mensajes.enviarMensaje);
router.put("/:id/estado", mensajes.cambiarEstado);
router.put("/:id/reaccion", mensajes.reaccionarMensaje);
router.delete("/:id", mensajes.eliminarMensaje);

module.exports = router;