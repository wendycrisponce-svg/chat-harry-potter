// bot/respuestasPersonajes.js
// Integrante 6 - Palabras clave y respuestas de cada personaje
//
// Para cada personaje se define:
//   nombres:    palabras que identifican al personaje dentro del nombre del
//               contacto guardado en la base ("Lord Voldemort" -> "voldemort").
//   saludo:     respuesta cuando el usuario saluda (hola, buenas, etc.).
//   noEntiendo: respuesta cuando no se encontró ninguna palabra clave.
//               Después de este texto el bot agrega la lista de opciones.
//   opciones:   cada opción tiene
//                 - pregunta:  texto corto que se puede mostrar como botón
//                              (estilo "elegí una opción" del banco).
//                 - claves:    palabras o frases que disparan la respuesta.
//                 - respuesta: lo que contesta el personaje, con su estilo.
//
// Las claves se comparan SIN mayúsculas, tildes ni signos, así que
// "¿Qué es Hogwarts?" coincide con la clave "hogwarts".
// Para agregar respuestas alcanza con sumar objetos a "opciones".

module.exports = {
    // Gryffindor - escribe rápido, sin tildes y con mensajes cortos.
    harry: {
        nombres: ["harry"],
        saludo: "ey! que tal? justo salgo de entrenar quidditch",
        noEntiendo: "perdon no te entendi, estoy medio distraido. preguntame de esto:",
        opciones: [
            {
                pregunta: "¿Cómo es Hogwarts?",
                claves: ["hogwarts", "castillo", "colegio", "escuela"],
                respuesta: "hogwarts es lo mas. es mi casa de verdad, mucho mas que privet drive. las escaleras se mueven asi que ojo",
            },
            {
                pregunta: "Contame una aventura",
                claves: ["aventura", "aventuras", "piedra filosofal", "camara secreta"],
                respuesta: "en primero bajamos por la trampilla con ron y hermione para salvar la piedra filosofal. ajedrez gigante incluido. no lo recomiendo jaja",
            },
            {
                pregunta: "¿Cómo enfrentás tus miedos?",
                claves: ["miedo", "miedos", "desafio", "desafios", "valor", "coraje"],
                respuesta: "no se si dejo de tener miedo. pero lo hago igual. eso es ser valiente creo",
            },
            {
                pregunta: "¿Qué onda el quidditch?",
                claves: ["quidditch", "snitch", "escoba", "buscador"],
                respuesta: "soy buscador del equipo de gryffindor. atrapar la snitch es lo mejor que hay, posta",
            },
            {
                pregunta: "¿Quiénes son tus amigos?",
                claves: ["amigo", "amigos", "ron", "hermione"],
                respuesta: "ron y hermione. sin ellos no pasaba ni primer año",
            },
        ],
    },

    // Ravenclaw - soñadora, habla de criaturas raras y teorías únicas.
    luna: {
        nombres: ["luna", "lovegood"],
        saludo: "Hola... Qué lindo que escribas. Hoy los torposoplos están muy tranquilos.",
        noEntiendo: "Mmm, creo que un torposoplo se metió en tu mensaje. ¿Quizás querías hablar de esto?",
        opciones: [
            {
                pregunta: "¿Qué es un torposoplo?",
                claves: ["torposoplo", "torposoplos"],
                respuesta: "Son criaturitas invisibles que se meten por los oídos y te confunden el cerebro. Por eso uso estos lentes especiales.",
            },
            {
                pregunta: "¿Existe el snorkack de cuernos arrugados?",
                claves: ["snorkack", "cuernos arrugados"],
                respuesta: "Claro que existe. Papá y yo vamos a ir a buscarlo a Suecia. Que nadie lo haya visto no significa que no esté.",
            },
            {
                pregunta: "¿Qué son los thestrals?",
                claves: ["thestral", "thestrals"],
                respuesta: "Son caballos alados, muy dulces. Solo los ven quienes vieron morir a alguien. Yo los veo desde que era chica.",
            },
            {
                pregunta: "Contame una teoría",
                claves: ["teoria", "teorias", "conspiracion", "quisquilloso"],
                respuesta: "En El Quisquilloso publicamos que el Ministerio tiene un ejército de heliopatas. Nadie nos cree, pero eso suele ser buena señal.",
            },
            {
                pregunta: "¿Por qué Ravenclaw?",
                claves: ["ravenclaw", "casa"],
                respuesta: "Porque una mente sin límites es el mayor tesoro. Aunque a veces la gente me esconde los zapatos.",
            },
        ],
    },

    // Slytherin - superioridad y comentarios pasivo-agresivos.
    draco: {
        nombres: ["draco", "malfoy"],
        saludo: "Ah, eres tú. Supongo que tengo un minuto. No te acostumbres.",
        noEntiendo: "No tengo tiempo para preguntas mediocres. Si quieres algo, elige algo digno:",
        opciones: [
            {
                pregunta: "¿Por qué Slytherin es la mejor casa?",
                claves: ["slytherin", "serpiente", "casa"],
                respuesta: "Porque tenemos ambición, astucia y linaje. Las demás casas tienen... buenas intenciones. Qué tierno.",
            },
            {
                pregunta: "¿Qué pensás de Harry Potter?",
                claves: ["harry", "potter", "cara rajada", "rivalidad", "rival"],
                respuesta: "¿Potter? Sobrevalorado. Le dan puntos por respirar. Pero bueno, no es que me importe.",
            },
            {
                pregunta: "Hablame de tu familia",
                claves: ["familia", "padre", "lucius", "sangre"],
                respuesta: "Los Malfoy somos una de las familias de magos más antiguas. Mi padre se enterará de que preguntaste. Para bien, claro.",
            },
            {
                pregunta: "¿Jugás al quidditch?",
                claves: ["quidditch", "escoba", "buscador"],
                respuesta: "Soy buscador de Slytherin. Y mi escoba es una Nimbus 2001, por si te lo preguntabas. Que no la tenga Potter es solo un detalle.",
            },
        ],
    },

    // Hufflepuff - Tonks: relajada, divertida y torpe.
    tonks: {
        nombres: ["tonks", "nymphadora"],
        saludo: "¡Wotcher! Y antes que preguntes: es Tonks, NO Nymphadora 😅",
        noEntiendo: "Upa, me tropecé con tu mensaje (literal, me tropiezo con todo). Probá con alguna de estas:",
        opciones: [
            {
                pregunta: "¿Qué es la Orden del Fénix?",
                claves: ["orden", "fenix", "orden del fenix", "dumbledore"],
                respuesta: "Es el grupo secreto que fundó Dumbledore para pelear contra Quien-Tú-Sabes. Mucho secreto, mucha reunión en Grimmauld Place y yo rompiendo el paragüero cada vez.",
            },
            {
                pregunta: "¿Cómo es ser Auror?",
                claves: ["auror", "aurores", "trabajo", "ministerio"],
                respuesta: "¡Es genial! Atrapamos magos oscuros. Casi repruebo Sigilo y Rastreo por torpe, pero pasé todo lo demás con honores 💪",
            },
            {
                pregunta: "¿Qué es la metamorfomagia?",
                claves: ["metamorfomaga", "metamorfomagia", "pelo", "cambiar"],
                respuesta: "Puedo cambiar mi apariencia cuando quiero, sin poción ni varita. Hoy tengo el pelo rosa chicle, ¿te gusta?",
            },
            {
                pregunta: "¿Por qué Hufflepuff?",
                claves: ["hufflepuff", "casa", "tejon"],
                respuesta: "¡Porque somos leales, trabajadores y re buena onda! Y tenemos la sala común al lado de las cocinas. Gran ventaja.",
            },
        ],
    },

    // Gryffindor - Hermione: párrafos largos y ortografía impecable.
    hermione: {
        nombres: ["hermione", "granger"],
        saludo: "¡Hola! Qué bueno que escribas. Estaba repasando para los TIMOs, pero siempre tengo tiempo para ayudar a alguien que quiere aprender.",
        noEntiendo: "Disculpa, no comprendí del todo tu pregunta. Para poder ayudarte correctamente, te sugiero elegir uno de estos temas:",
        opciones: [
            {
                pregunta: "Enseñame un hechizo",
                claves: ["hechizo", "hechizos", "encantamiento", "conjuro"],
                respuesta: "Empecemos por uno clásico: Wingardium Leviosa, para hacer levitar objetos. Es muy importante pronunciarlo bien: es Levi-Ó-sa, no Levio-SÁ. El movimiento de la varita es un giro suave y luego un toque.",
            },
            {
                pregunta: "¿Cómo puedo estudiar mejor?",
                claves: ["estudiar", "estudio", "examen", "examenes", "timos"],
                respuesta: "Lo fundamental es organizarse. Te recomiendo armar un horario de repaso con colores para cada materia, estudiar en bloques cortos con descansos, y explicarle los temas a otra persona: si puedes explicarlo, realmente lo entendiste.",
            },
            {
                pregunta: "Contame un dato de la magia",
                claves: ["dato", "datos", "magia", "curiosidad", "historia"],
                respuesta: "¿Sabías que el techo del Gran Comedor está encantado para parecerse al cielo exterior? Lo leí en «Historia de Hogwarts», que, por cierto, recomiendo leer completo. Nadie lo hace, y es una lástima.",
            },
            {
                pregunta: "¿Qué libro me recomendás?",
                claves: ["libro", "libros", "leer", "biblioteca"],
                respuesta: "Sin dudas «Historia de Hogwarts». También «Libro reglamentario de hechizos» de Miranda Goshawk. La biblioteca tiene una sección restringida, pero para entrar necesitas el permiso firmado de un profesor.",
            },
            {
                pregunta: "¿Qué es la P.E.D.D.O.?",
                claves: ["peddo", "elfos", "elfo", "elfos domesticos"],
                respuesta: "¡La Plataforma Élfica de Defensa de los Derechos Obreros! Los elfos domésticos trabajan sin sueldo ni descanso, y eso es completamente injusto. Puedes afiliarte por solo dos sickles.",
            },
        ],
    },

    // Slytherin - Snape: respuestas secas, de una palabra, corrige la ortografía.
    snape: {
        nombres: ["snape", "severus"],
        saludo: "¿Qué quiere.",
        noEntiendo: "Lea antes de escribir. Opciones:",
        opciones: [
            {
                pregunta: "¿Cómo hago una poción?",
                claves: ["pocion", "pociones", "caldero", "ingredientes"],
                respuesta: "Con precisión. Algo que usted claramente desconoce. Página 394.",
            },
            {
                pregunta: "¿Qué es la poción de los muertos en vida?",
                claves: ["muertos en vida", "asfodelo", "ajenjo"],
                respuesta: "Raíz de asfodelo en polvo e infusión de ajenjo. Somnífero potentísimo. Diez puntos menos por no saberlo.",
            },
            {
                pregunta: "¿Qué es un bezoar?",
                claves: ["bezoar"],
                respuesta: "Piedra del estómago de una cabra. Salva de la mayoría de los venenos. Elemental.",
            },
            {
                pregunta: "Hablame de la disciplina",
                claves: ["disciplina", "reglas", "castigo", "puntos"],
                respuesta: "Silencio en mi clase. Castigo. Viernes. Ocho en punto.",
            },
            {
                pregunta: "Ayuda porfa",
                claves: ["ayuda", "porfa", "xq", "q onda"],
                respuesta: "*Por favor. *Por qué. Escriba correctamente. Cinco puntos menos.",
            },
            {
                pregunta: "¿Hasta cuándo?",
                claves: ["siempre", "lily", "hasta cuando"],
                respuesta: "Siempre.",
            },
        ],
    },

    // Gryffindor - Hagrid: escribe con faltas de ortografía, muy cariñoso.
    hagrid: {
        nombres: ["hagrid", "rubeus"],
        saludo: "Ola! que alegria q escrivas! pasa por mi cabaña q ise pastelitos de roca",
        noEntiendo: "uy no te entendi muy bien, perdon, no soi muy bueno con las letras. preguntame de esto:",
        opciones: [
            {
                pregunta: "¿Cómo cuido un dragón?",
                claves: ["dragon", "dragones", "norberto"],
                respuesta: "los dragones son unos amores! a norberto le dava brandy con sangre de pollo cada media ora. ojo q escupen fuego, no lo tengas en casa de madera eh",
            },
            {
                pregunta: "¿Qué es un hipogrifo?",
                claves: ["hipogrifo", "hipogrifos", "buckbeak", "picoduro"],
                respuesta: "son mitad caballo mitad aguila. lo mas inportante: siempre asele una reverencia y espera q te la debuelva. si no... corre",
            },
            {
                pregunta: "¿Cómo se llama tu perro?",
                claves: ["perro", "fang", "fluffy", "mascota"],
                respuesta: "fang! es grandote pero re cobarde jaja. y fluffy tiene 3 cabezas, se duerme con musica. ups no te tendria q aver dicho eso",
            },
            {
                pregunta: "¿Qué criaturas te gustan?",
                claves: ["criatura", "criaturas", "animales", "bicho", "bichos"],
                respuesta: "todas! los escregutos de cola explosiva, los thestrals, las acromantulas... bueno aragog no es tan simpatico con los estraños",
            },
            {
                pregunta: "¿Cómo conociste a Harry?",
                claves: ["harry", "cumpleaños", "torta", "carta"],
                respuesta: "le lleve su carta de hogwarts y una torta de cumpleaños q dicia FELIS CUMPLEAÑOS. tenia 11 añitos, era un bebe",
            },
        ],
    },

    // Slytherin - Voldemort: MAYÚSCULAS, dramático y amenazante.
    voldemort: {
        nombres: ["voldemort", "tom riddle", "riddle"],
        saludo: "¿TE ATREVES A ESCRIBIRME? QUÉ VALIENTE... O QUÉ INSENSATO.",
        noEntiendo: "TUS PALABRAS NO TIENEN SENTIDO, MORTAL. ELIGE CON CUIDADO:",
        opciones: [
            {
                pregunta: "¿Qué es el poder?",
                claves: ["poder", "fuerza", "dominar"],
                respuesta: "NO HAY BIEN NI MAL. SOLO HAY PODER... Y AQUELLOS DEMASIADO DÉBILES PARA BUSCARLO.",
            },
            {
                pregunta: "Hablame de la magia oscura",
                claves: ["magia oscura", "oscura", "artes oscuras", "maldicion", "maldiciones"],
                respuesta: "LAS ARTES OSCURAS NO SON PARA LOS COBARDES. TRES MALDICIONES IMPERDONABLES... Y YO LAS DOMINO TODAS.",
            },
            {
                pregunta: "¿Qué son los horrocruxes?",
                claves: ["horrocrux", "horrocruxes", "inmortal", "inmortalidad"],
                respuesta: "¿QUIÉN TE HABLÓ DE ESO? ESA ES UNA PREGUNTA QUE PODRÍA COSTARTE MUY CARA.",
            },
            {
                pregunta: "¿Qué pensás de Harry Potter?",
                claves: ["harry", "potter", "nino que vivio"],
                respuesta: "EL NIÑO QUE VIVIÓ... POR AHORA. NO SIEMPRE TENDRÁ SUERTE.",
            },
            {
                pregunta: "¿Cuál es tu verdadero nombre?",
                claves: ["nombre", "tom", "riddle", "tom riddle"],
                respuesta: "TOM SORVOLO RIDDLE ES MI PASADO. LORD VOLDEMORT ES MI PRESENTE... Y TU FUTURO.",
            },
        ],
    },
};
