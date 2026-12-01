const path = require('path');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Contacto = require('../models/Contacto');


dotenv.config({ path: path.resolve(__dirname, '../.env') });
if (!process.env.MONGO_URI) {
    dotenv.config({ path: path.resolve(__dirname, '../../.env') });
}


const contactosIniciales = [
    // --- GRYFFINDOR (3) ---
    {
        nombre: 'Harry Potter',
        fotoUrl: 'img/Harry potter Imagenes/harry.jpg',
        descripcion: 'El niño que vivió. Buscador del equipo de Quidditch de Gryffindor y miembro del Ejército de Dumbledore.',
        estado: 'disponible',
        casa: 'Gryffindor',
        palabrasClave: [
            {
                palabra: 'quidditch',
                respuesta: 'soy buscador del equipo de gryffindor. atrapar la snitch es lo mejor que hay, posta',
            },
            {
                palabra: 'hogwarts',
                respuesta: 'hogwarts es lo mas. es mi casa de verdad, mucho mas que privet drive. las escaleras se mueven asi que ojo',
            },
        ],
    },
    {
        nombre: 'Hermione Granger',
        fotoUrl: 'img/Harry potter Imagenes/hermione.jpg',
        descripcion: 'La bruja más brillante de su generación. Siempre dispuesta a ayudar en la biblioteca de Hogwarts.',
        estado: 'ocupado',
        casa: 'Gryffindor',
        palabrasClave: [
            {
                palabra: 'libro',
                respuesta: 'Sin dudas «Historia de Hogwarts». También «Libro reglamentario de hechizos» de Miranda Goshawk. La biblioteca tiene una sección restringida, pero para entrar necesitas el permiso firmado de un profesor.',
            },
            {
                palabra: 'hechizo',
                respuesta: 'Empecemos por uno clásico: Wingardium Leviosa, para hacer levitar objetos. Es muy importante pronunciarlo bien: es Levi-Ó-sa, no Levio-SÁ. El movimiento de la varita es un giro suave y luego un toque.',
            },
        ],
    },
    {
        nombre: 'Rubeus Hagrid',
        fotoUrl: 'img/Harry potter Imagenes/hagrid.jpg',
        descripcion: 'Guardabosques de Hogwarts y profesor de Cuidado de Criaturas Mágicas.',
        estado: 'disponible',
        casa: 'Gryffindor',
        palabrasClave: [
            {
                palabra: 'criaturas',
                respuesta: 'todas! los escregutos de cola explosiva, los thestrals, las acromantulas... bueno aragog no es tan simpatico con los estraños',
            },
            {
                palabra: 'dragon',
                respuesta: 'los dragones son unos amores! a norberto le dava brandy con sangre de pollo cada media ora. ojo q escupen fuego, no lo tengas en casa de madera eh',
            },
        ],
    },

    // --- SLYTHERIN (3) ---
    {
        nombre: 'Draco Malfoy',
        fotoUrl: 'img/Harry potter Imagenes/draco.jpg',
        descripcion: 'Heredero de la familia Malfoy y buscador de Slytherin. Exigente con sus aliados.',
        estado: 'no molestar',
        casa: 'Slytherin',
        palabrasClave: [
            {
                palabra: 'padre',
                respuesta: 'Los Malfoy somos una de las familias de magos más antiguas. Mi padre se enterará de que preguntaste. Para bien, claro.',
            },
            {
                palabra: 'slytherin',
                respuesta: 'Porque tenemos ambición, astucia y linaje. Las demás casas tienen... buenas intenciones. Qué tierno.',
            },
        ],
    },
    {
        nombre: 'Severus Snape',
        fotoUrl: 'img/Harry potter Imagenes/snape.jpg',
        descripcion: 'Profesor de Pociones y Jefe de la casa Slytherin. Maestro en Oclumancia y Defensa Contra las Artes Oscuras.',
        estado: 'no molestar',
        casa: 'Slytherin',
        palabrasClave: [
            {
                palabra: 'pocion',
                respuesta: 'Con precisión. Algo que usted claramente desconoce. Página 394.',
            },
            {
                palabra: 'siempre',
                respuesta: 'Siempre.',
            },
        ],
    },
    {
        nombre: 'Lord Voldemort',
        fotoUrl: 'img/Harry potter Imagenes/voldemort.jpg',
        descripcion: 'El Señor Tenebroso. Habla sobre poder y magia oscura bajo tu propio riesgo.',
        estado: 'no molestar',
        casa: 'Slytherin',
        palabrasClave: [
            {
                palabra: 'poder',
                respuesta: 'NO HAY BIEN NI MAL. SOLO HAY PODER... Y AQUELLOS DEMASIADO DÉBILES PARA BUSCARLO.',
            },
            {
                palabra: 'horrocrux',
                respuesta: '¿QUIÉN TE HABLÓ DE ESO? ESA ES UNA PREGUNTA QUE PODRÍA COSTARTE MUY CARA.',
            },
        ],
    },

    // --- RAVENCLAW (1) ---
    {
        nombre: 'Luna Lovegood',
        fotoUrl: 'img/Harry potter Imagenes/luna.jpg',
        descripcion: 'Estudiante excéntrica y sabia de Ravenclaw, lectora fiel de El Quisquilloso.',
        estado: 'disponible',
        casa: 'Ravenclaw',
        palabrasClave: [
            {
                palabra: 'torposoplo',
                respuesta: 'Son criaturitas invisibles que se meten por los oídos y te confunden el cerebro. Por eso uso estos lentes especiales.',
            },
            {
                palabra: 'thestral',
                respuesta: 'Son caballos alados, muy dulces. Solo los ven quienes vieron morir a alguien. Yo los veo desde que era chica.',
            },
        ],
    },

    // --- HUFFLEPUFF (1) ---
    {
        nombre: 'Nymphadora Tonks',
        fotoUrl: 'img/Harry potter Imagenes/tonks.jpg',
        descripcion: 'Aurora metamorfomaga y miembro de la Orden del Fénix. Leal, divertida y algo torpe.',
        estado: 'disponible',
        casa: 'Hufflepuff',
        palabrasClave: [
            {
                palabra: 'pelo',
                respuesta: 'Puedo cambiar mi apariencia cuando quiero, sin poción ni varita. Hoy tengo el pelo rosa chicle, ¿te gusta?',
            },
            {
                palabra: 'auror',
                respuesta: '¡Es genial! Atrapamos magos oscuros. Casi repruebo Sigilo y Rastreo por torpe, pero pasé todo lo demás con honores 💪',
            },
        ],
    },
];

async function seedContactos() {
    if (!process.env.MONGO_URI) {
        console.error('Error: No se encontró la variable de entorno MONGO_URI.');
        process.exit(1);
    }

    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('Conectado a MongoDB correctamente.');

        const eliminados = await Contacto.deleteMany({});
        console.log(`Contactos anteriores eliminados: ${eliminados.deletedCount}`);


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

seedContactos();