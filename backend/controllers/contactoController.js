const mongoose = require('mongoose');
const Contacto = require('../models/contacto');

//Verifica si el modelo Mensaje ya está registrado en mongoose. Si no lo está, intenta requerirrlo.
function obtenerModeloMensaje() {
    if (mongoose.models.Mensaje) {
        return mongoose.models.Mensaje;
    }

    try {
        return require('../models/Mensaje');
    } catch (error) {
        if (error.code === 'MODULE_NOT_FOUND') {
            return null;
        }
        throw error;
    }
}
//Trae la lista de contactos y agrega el último mensaje y los no leídos.
const getContactos = async (req, res) => {
    try {
        const contactos = await Contacto.find().sort({ nombre: 1 }).lean();
        const Mensaje = obtenerModeloMensaje();

        const contactosConResumen = await Promise.all(
            contactos.map(async (contacto) => {
                let ultimoMensaje = null;
                let mensajesNoLeidos = 0;

                if (Mensaje && typeof Mensaje.resumenDeContacto === 'function') {
                    const resumen = await Mensaje.resumenDeContacto(contacto._id);
                    ultimoMensaje = resumen?.ultimoMensaje ?? null;
                    mensajesNoLeidos = Number.isInteger(resumen?.mensajesNoLeidos)
                        ? resumen.mensajesNoLeidos
                        : 0;
                }

                return {
                    ...contacto,
                    ultimoMensaje,
                    mensajesNoLeidos,
                    noLeidos: mensajesNoLeidos,
                };
            })
        );

        return res.status(200).json(contactosConResumen);
    } catch (error) {
        console.error('Error en getContactos:', error);
        return res.status(500).json({
            mensaje: 'Error al obtener la lista de contactos.',
            error: error.message,
        });
    }
};

module.exports = {
    getContactos,
};
