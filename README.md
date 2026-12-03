README · MD
⚡ Chat Mágico - Fandom Harry Potter
Trabajo Práctico grupal de desarrollo web full-stack. Consiste en una aplicación de chat interactiva con personajes del universo de Harry Potter, respuestas automáticas por palabras clave, estados de mensaje en tiempo real y perfil editable.
🧙‍♂️ Temática Elegida
Personajes de Fandom (Harry Potter): Los contactos son personajes icónicos de la saga (como Harry, Hermione, Snape, Dumbledore, etc.), cada uno con su propio repertorio de respuestas automáticas y palabras clave.

🧰 Tecnologías
Frontend: HTML, CSS y JavaScript, con Bootstrap 5.3.9 (por CDN).
Backend: Node.js, Express y Mongoose.
Base de datos: MongoDB.

🚀 Instrucciones de Instalación y Puesta en Marcha
Requisitos previos
Node.js 20.19 o superior (https://nodejs.org). Para comprobarlo: node -v.
MongoDB, instalado en tu computadora (MongoDB Community Server) o una base gratuita en la nube (MongoDB Atlas).
Visual Studio Code con la extensión Live Server, para abrir el frontend.


1. Clonar el repositorio
bash
git clone https://github.com/wendycrisponce-svg/chat-harry-potter.git
cd chat-harry-potter


2. Instalar las dependencias
Desde la carpeta chat-harry-potter (la que contiene package.json):
bash
npm install


3. Configurar las variables de entorno
Copiá el archivo .env.example y renombrá la copia a .env (en la misma carpeta, junto a package.json). Completá los valores:
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/chat_hp
PORT: puerto del servidor. El frontend espera 3000 (se define en ChatApp/javaScript/config.js).
MONGO_URI: dirección de la base de datos.
MongoDB instalado en tu computadora: mongodb://127.0.0.1:27017/chat_hp
MongoDB Atlas: la dirección que figura en Connect → Drivers (empieza con mongodb+srv://), agregando /chat_hp antes del ?.
El archivo .env contiene datos privados y no se sube al repositorio.


4. Cargar los personajes en la base de datos
bash
node backend/scripts/seedContactos.js
Crea los 8 personajes. Si se vuelve a ejecutar, reemplaza los contactos anteriores.


5. Iniciar el servidor
bash
node backend/server.js
Tiene que mostrar Conectado a MongoDB correctamente. y Servidor ejecutándose en http://localhost:3000. Dejá esa terminal abierta mientras uses la aplicación.


6. Abrir la aplicación
En Visual Studio Code, abrí la carpeta chat-harry-potter, hacé clic derecho sobre ChatApp/login.html y elegí Open with Live Server.


7. Iniciar sesión
Usuario: admin
Contraseña: hogwarts123


Después del login se llega a la lista de personajes. Desde ahí se puede abrir una conversación, enviar mensajes, reaccionar con emojis, eliminar mensajes y editar el perfil (menú de arriba a la derecha → Mi perfil).

📁 Estructura del proyecto
chat-harry-potter/
├── backend/                  # Backend (Express + Mongoose)
│   ├── bot/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── scripts/              # Carga inicial de contactos
│   ├── MENSAJES.md
│   └── server.js
├── ChatApp/                  # Frontend
│   ├── assets/
│   ├── css/
│   │   └── styles.css        # Estilos propios (lo demás es Bootstrap)
│   ├── img/
│   ├── javaScript/           # Scripts del frontend
│   │   ├── acciones-mensaje.js
│   │   ├── api.js
│   │   ├── config.js
│   │   ├── conversacion.js
│   │   ├── index.js
│   │   ├── login.js
│   │   ├── musica.js
│   │   ├── perfil.js
│   │   ├── redimensionar-panel.js
│   │   ├── sesion.js
│   │   ├── split-chat.js
│   │   └── utils.js
│   ├── melodia/              # Música ambiente
│   ├── conversacion.html     # Conversación
│   ├── index.html            # Lista de personajes
│   ├── login.html            # Inicio de sesión
│   └── perfil.html           # Perfil editable
├── .env
├── .env.example
├── .gitignore
├── package-lock.json
├── package.json
└── README.md

🛠️ Solución de problemas
npm install dice que la ejecución de scripts está deshabilitada (Windows). Abrí PowerShell y ejecutá: Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned. Después repetí el comando.

La lista de personajes muestra "No se pudo conectar con el servidor". Verificá que el servidor esté iniciado (paso 5) y que API_URL en ChatApp/javaScript/config.js sea http://localhost:3000.

El servidor no arranca y dice MONGO_URI no encontrada o no conecta. Revisá que exista el archivo .env y que MongoDB esté en ejecución (o que la dirección de Atlas sea correcta y tu IP esté permitida).


Error EADDRINUSE. El puerto 3000 ya está ocupado por otro proceso. Cerralo y volvé a iniciar el servidor.
Los datos de perfil aparecen vacíos. Todavía no hay un perfil guardado. Completá el formulario en Mi perfil y apretá Guardar cambios.

