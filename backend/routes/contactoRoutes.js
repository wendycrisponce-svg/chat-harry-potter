const express = require('express');
//Importa el controlador de contactos
const { getContactos } = require('../controllers/contactoController');

const router = express.Router();

// Ruta GET /api/contactos -> Lista de personajes/contactos
router.get('/', getContactos);
// Exportamos el enrutador para que sea registrado en el server.js principal
module.exports = router;
