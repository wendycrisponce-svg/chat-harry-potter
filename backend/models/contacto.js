//Importa mongoose para definir los esquemas de la base de datos e interactuar con MongoDB 
const mongoose = require('mongoose');
//Define la estructura de cada objeto dentro del array de palabras clave de un personaje.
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

// Esquema principal del Contacto (personajesHarry Potter)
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
 // Define un array de objetos de palabras clave, cada uno con su palabra y respuesta correspondiente.       
        palabrasClave: {
            type: [palabraClaveSchema],
            default: [],
        },
    },
    {
        timestamps: true,
    }
);
//Exporta el modelo de Contacto para que pueda ser utilizado. 

module.exports = mongoose.model('Contacto', contactoSchema);
