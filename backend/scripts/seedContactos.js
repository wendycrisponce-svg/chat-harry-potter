const path = require('node:path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Contacto = require('../models/contacto');

// Carga variables de entorno desde backend/.env
dotenv.config({ path: path.resolve(__dirname, '../.env') });
if (!process.env.MONGO_URI) {
    dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}

// Construye cada contacto evitando duplicación de estructura
function crearContacto(nombre, archivoFoto, casa, estado, descripcion, paresClave) {
    return {
        nombre,
        fotoUrl: `img/Harry potter Imagenes/${archivoFoto}`,
        descripcion,
        estado,
        casa,
        palabrasClave: paresClave.map(([palabra, respuesta]) => ({ palabra, respuesta })),
    };
}

// Carga de 8 personajes compatibles con el bot y las imágenes del repositorio
const contactosIniciales = [
    crearContacto(
        'Harry Potter',
        'harry.jpg',
        'Gryffindor',
        'disponible',
        'Para hablar sobre Hogwarts, sus aventuras y cómo enfrentar los desafíos.',
        [
            ['quidditch', 'soy buscador del equipo de gryffindor. atrapar la snitch es lo mejor que hay, posta'],
            ['hogwarts', 'hogwarts es lo mas. es mi casa de verdad, mucho mas que privet drive. las escaleras se mueven asi que ojo'],
        ]
    ),
    crearContacto(
        'Hermione Granger',
        'hermione.jpg',
        'Gryffindor',
        'ocupado',
        'Hermione te enseñará hechizos, datos de la magia y a estudiar mejor.',
        [
            ['libro', 'Sin dudas «Historia de Hogwarts». También «Libro reglamentario de hechizos» de Miranda Goshawk. La biblioteca tiene una sección restringida, pero para entrar necesitas el permiso firmado de un profesor.'],
            ['hechizo', 'Empecemos por uno clásico: Wingardium Leviosa, para hacer levitar objetos. Es muy importante pronunciarlo bien: es Levi-Ó-sa, no Levio-SÁ. El movimiento de la varita es un giro suave y luego un toque.'],
        ]
    ),
    crearContacto(
        'Rubeus Hagrid',
        'hagrid.jpg',
        'Gryffindor',
        'disponible',
        'Habla con Hagrid si quieres aprender a cuidar criaturas mágicas.',
        [
            ['criaturas', 'todas! los escregutos de cola explosiva, los thestrals, las acromantulas... bueno aragog no es tan simpatico con los estraños'],
            ['dragon', 'los dragones son unos amores! a norberto le dava brandy con sangre de pollo cada media ora. ojo q escupen fuego, no lo tengas en casa de madera eh'],
        ]
    ),
    crearContacto(
        'Draco Malfoy',
        'draco.jpg',
        'Slytherin',
        'ocupado',
        'Para hablar sobre Slytherin, su rivalidad con Harry y por qué es el mejor.',
        [
            ['padre', 'Los Malfoy somos una de las familias de magos más antiguas. Mi padre se enterará de que preguntaste. Para bien, claro.'],
            ['slytherin', 'Porque tenemos ambición, astucia y linaje. Las demás casas tienen... buenas intenciones. Qué tierno.'],
        ]
    ),
    crearContacto(
        'Severus Snape',
        'snape.jpg',
        'Slytherin',
        'no molestar',
        'Para hablar sobre pociones y disciplina... si te atreves.',
        [
            ['pocion', 'Con precisión. Algo que usted claramente desconoce. Página 394.'],
            ['siempre', 'Siempre.'],
        ]
    ),
    crearContacto(
        'Lord Voldemort',
        'voldemort.jpg',
        'Slytherin',
        'no molestar',
        'Para hablar sobre poder y magia oscura, bajo tu propio riesgo.',
        [
            ['poder', 'NO HAY BIEN NI MAL. SOLO HAY PODER... Y AQUELLOS DEMASIADO DÉBILES PARA BUSCARLO.'],
            ['horrocrux', '¿QUIÉN TE HABLÓ DE ESO? ESA ES UNA PREGUNTA QUE PODRÍA COSTARTE MUY CARA.'],
        ]
    ),
    crearContacto(
        'Luna Lovegood',
        'luna.jpg',
        'Ravenclaw',
        'disponible',
        'Habla con Luna sobre criaturas que casi nadie ha visto y teorías únicas.',
        [
            ['torposoplo', 'Son criaturitas invisibles que se meten por los oídos y te confunden el cerebro. Por eso uso estos lentes especiales.'],
            ['thestral', 'Son caballos alados, muy dulces. Solo los ven quienes vieron morir a alguien. Yo los veo desde que era chica.'],
        ]
    ),
    crearContacto(
        'Nymphadora Tonks',
        'tonks.jpg',
        'Hufflepuff',
        'disponible',
        'Habla con Tonks sobre la Orden del Fénix, su trabajo como Auror y la metamorfomagia.',
        [
            ['pelo', 'Puedo cambiar mi apariencia cuando quiero, sin poción ni varita. Hoy tengo el pelo rosa chicle, ¿te gusta?'],
            ['auror', '¡Es genial! Atrapamos magos oscuros. Casi repruebo Sigilo y Rastreo por torpe, pero pasé todo lo demás con honores 💪'],
        ]
    ),
];

async function seedContactos() {
    if (!process.env.MONGO_URI) {
        console.error('Error: No se encontró la variable de entorno MONGO_URI.');
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Conectado a MongoDB correctamente.');

        // Elimina los contactos previos para evitar duplicados
        const eliminados = await Contacto.deleteMany({});
        console.log(`Contactos anteriores eliminados: ${eliminados.deletedCount}`);

        // Inserta los 8 personajes 
        const insertados = await Contacto.insertMany(contactosIniciales);
        console.log(`¡Seed completado con éxito! Se insertaron ${insertados.length} contactos:`);
        insertados.forEach((contacto) => {
            console.log(` - ${contacto.nombre} (${contacto.casa})`);
        });

        await mongoose.connection.close();
        console.log('Conexión a MongoDB cerrada.');
        process.exit(0);
    } catch (error) {
        console.error('Error al ejecutar el script de seed:', error);
        if (mongoose.connection.readyState !== 0) {
            await mongoose.connection.close();
        }
        process.exit(1);
    }
}

seedContactos().catch((error) => {
    console.error('Error inesperado en seedContactos:', error);
    process.exit(1);
});