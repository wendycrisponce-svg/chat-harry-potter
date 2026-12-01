const express = require('express');
const { getContactos } = require('../controllers/contactoController');

const router = express.Router();

// Ruta GET /api/contactos -> Lista de personajes/contactos
router.get('/', getContactos);

module.exports = router;
