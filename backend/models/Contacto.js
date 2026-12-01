const mongoose = require('mongoose');

const palabraClaveSchema = new mongoose.Schema(
    {
        palabra: {
            type: String,
            required: [true, 'La palabra clave es obligatoria'],
            trim: true,
        },
        respuesta: {
            type: String,
            required: [true, 'La respuesta  es obligatoria'],
            trim: true,
        },
    },
    { _id: false }
);

// Esquema principal del Contacto (personaje del universo Harry Potter)
const contactoSchema = new mongoose.Schema(
    {
        nombre: {
            type: String,
            required: [true, 'El nombre del personaje es obligatorio'],
            trim: true,
        },
        fotoUrl: {
            type: String,
            trim: true,
            default: '',
        },
        descripcion: {
            type: String,
            trim: true,
            default: '',
        },
        estado: {
            type: String,
            enum: {
                values: ['disponible', 'ocupado', 'no molestar'],
                message: 'El estado debe ser: disponible, ocupado o no molestar',
            },
            default: 'disponible',
        },
        casa: {
            type: String,
            required: [true, 'La casa es obligatoria'],
            enum: {
                values: ['Gryffindor', 'Slytherin', 'Ravenclaw', 'Hufflepuff'],
                message: 'La casa debe ser Gryffindor, Slytherin, Ravenclaw o Hufflepuff',
            },
        },
        palabrasClave: {
            type: [palabraClaveSchema],
            default: [],
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model('Contacto', contactoSchema);
