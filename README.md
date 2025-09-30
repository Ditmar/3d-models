# 🌀 Sistemas Dinámicos 3D - Atractores Caóticos

Una aplicación interactiva que visualiza **sistemas dinámicos caóticos** en tiempo real usando **Three.js**, **Vite** y **Express**. Observa cómo los atractores extraños dibujan sus trayectorias tridimensionales paso a paso.

## 🌟 Sistemas Implementados

### 🌀 **Atractor de Lorenz**

- **Ecuaciones**: `dx/dt = σ(y-x)`, `dy/dt = x(ρ-z)-y`, `dz/dt = xy-βz`
- **Parámetros clásicos**: σ=10, ρ=28, β=8/3
- **Comportamiento**: Mariposa caótica con dos lóbulos

### 🌊 **Atractor de Rössler**

- **Ecuaciones**: `dx/dt = -y-z`, `dy/dt = x+ay`, `dz/dt = b+z(x-c)`
- **Parámetros típicos**: a=0.2, b=0.2, c=5.7
- **Comportamiento**: Espiral caótica con estructura toroidal

### ⚡ **Circuito de Chua**

- **Ecuaciones**: `dx/dt = α(y-x-f(x))`, `dy/dt = x-y+z`, `dz/dt = -βy`
- **Función no lineal**: `f(x) = m₁x + ½(m₀-m₁)(|x+1|-|x-1|)`
- **Parámetros típicos**: α=15.6, β=28, m₀=-1.14, m₁=-0.71
- **Comportamiento**: Primer atractor caótico implementado en circuito eléctrico real

## 🎛️ Características Técnicas

- ✨ **Visualización en tiempo real** - Trayectorias que se dibujan punto a punto
- � **Colores dinámicos** - Gradientes basados en posición y tiempo
- 🔧 **Controles interactivos** - Parámetros ajustables en tiempo real
- � **Integración numérica** - Método Runge-Kutta de 4º orden
- ⚡ **Optimización** - Gestión eficiente de miles de puntos
- 🎛️ **Controles de cámara** - OrbitControls para exploración 3D
- � **Estadísticas en vivo** - FPS, puntos, tiempo de simulación

## 📁 Estructura del Proyecto

\`\`\`
threejs-vite-express-app/
├── src/
│ └── main.js # Aplicación Three.js principal
├── public/ # Archivos estáticos
├── config/ # Configuraciones adicionales
├── dist/ # Build de producción (generado)
├── index.html # HTML principal
├── server.js # Servidor Express
├── vite.config.js # Configuración de Vite
├── package.json # Dependencias y scripts
├── .env.example # Variables de entorno de ejemplo
├── .env # Variables de entorno (local)
└── README.md # Este archivo
\`\`\`

## 🛠️ Instalación

1. **Clonar o descargar el proyecto**

2. **Instalar dependencias**
   \`\`\`bash
   npm install
   \`\`\`

3. **Configurar variables de entorno**
   \`\`\`bash

   # Copiar el archivo de ejemplo

   copy .env.example .env

   # Editar .env según tus necesidades

   \`\`\`

## 🚀 Uso

### Desarrollo con Vite (Recomendado)

Para desarrollo con hot reload y recarga automática:

\`\`\`bash
npm run dev
\`\`\`

- 🌐 Abre automáticamente: **http://localhost:3000**
- 🔄 Hot reload activado
- 🛠️ DevTools de Vite disponibles

### Construcción para Producción

\`\`\`bash

# Construir la aplicación

npm run build

# Iniciar servidor Express en producción

npm start
\`\`\`

- 🌐 Servidor disponible en: **http://localhost:4000**
- 📦 Sirve archivos optimizados desde `/dist`
- 🛡️ Incluye middlewares de seguridad

### Scripts Disponibles

| Comando                | Descripción                             |
| ---------------------- | --------------------------------------- |
| \`npm run dev\`        | Inicia Vite en modo desarrollo          |
| \`npm run build\`      | Construye la aplicación para producción |
| \`npm run preview\`    | Preview del build con Vite              |
| \`npm start\`          | Inicia servidor Express                 |
| \`npm run server:dev\` | Servidor Express con nodemon            |

## 🎮 Controles

### 🖱️ **Mouse/Touchpad**

- **Click y arrastra** - Rotar cámara alrededor del atractor
- **Scroll** - Zoom in/out para ver detalles o visión general
- **Click derecho + arrastrar** - Panorámica

### ⌨️ **Teclado**

- **'P'** - Pausar/reanudar la simulación
- **'R'** - Reiniciar sistema con condiciones iniciales aleatorias
- **'S'** - Capturar screenshot en alta resolución

### 🎛️ **Panel de Control**

- **Sliders de parámetros** - Ajustar σ, ρ, β (Lorenz), a, b, c (Rössler), o α, β, m₀, m₁ (Chua)
- **Velocidad** - Controlar velocidad de la simulación
- **Longitud de trayectoria** - Número de puntos visibles
- **Botón Reset** - Reiniciar completamente el sistema
- **Info del circuito** - (Solo Chua) Información técnica del circuito

## 🌐 **Navegación del Sistema**

- **Página principal**: `http://localhost:3000/` - Menú de selección de sistemas
- **Atractor de Lorenz**: `http://localhost:3000/lorenz.html` - Sistema meteorológico caótico
- **Atractor de Rössler**: `http://localhost:3000/rossler.html` - Sistema espiral toroidal  
- **Circuito de Chua**: `http://localhost:3000/chua.html` - Circuito eléctrico caótico

## ⚙️ Configuración

### Variables de Entorno

Edita el archivo \`.env\` para personalizar:

\`\`\`env
PORT=4000 # Puerto del servidor Express
NODE_ENV=development # Entorno (development/production)
CORS_ORIGIN=http://localhost:3000 # Origen permitido para CORS
APP_NAME=ThreeJS Vite Express App # Nombre de la aplicación
APP_VERSION=1.0.0 # Versión de la aplicación
\`\`\`

### Configuración de Vite

Personaliza \`vite.config.js\` para:

- Puerto de desarrollo
- Configuración del build
- Plugins adicionales

### Configuración del Servidor

Modifica \`server.js\` para:

- Rutas de API adicionales
- Middlewares personalizados
- Configuración de seguridad

## 🎨 Personalización

### Modificar la Escena Three.js

Edita \`src/main.js\` para:

- Añadir nuevos objetos 3D
- Cambiar materiales y texturas
- Implementar animaciones personalizadas
- Añadir interactividad

### Añadir Nuevos Modelos

\`\`\`javascript
// Ejemplo: Cargar modelo GLTF
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
loader.load('/models/mi-modelo.gltf', (gltf) => {
this.scene.add(gltf.scene);
});
\`\`\`

### Estilizar la Interfaz

Modifica los estilos CSS en \`index.html\` o crea archivos CSS separados.

## 📦 Dependencias

### Producción

- **three** - Biblioteca de gráficos 3D
- **express** - Framework web para Node.js
- **dotenv** - Carga variables de entorno
- **cors** - Middleware CORS
- **helmet** - Middlewares de seguridad
- **compression** - Compresión gzip

### Desarrollo

- **vite** - Build tool y dev server
- **nodemon** - Reinicio automático del servidor

## 🚀 Despliegue

### Producción Local

\`\`\`bash
npm run build
npm start
\`\`\`

### Docker (Opcional)

Crear \`Dockerfile\`:

\`\`\`dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package\*.json ./
RUN npm ci --only=production
COPY . .
RUN npm run build
EXPOSE 4000
CMD ["npm", "start"]
\`\`\`

### Servicios en la Nube

- **Vercel/Netlify**: Para archivos estáticos (build)
- **Heroku/Railway**: Para aplicación completa
- **AWS/Azure/GCP**: Para despliegue escalable

## 🐛 Solución de Problemas

### Puerto en Uso

\`\`\`bash

# Cambiar puerto en .env

PORT=5000
\`\`\`

### Problemas de CORS

\`\`\`bash

# Configurar CORS_ORIGIN en .env

CORS_ORIGIN=\*
\`\`\`

### Errores de Three.js

- Verificar compatibilidad del navegador con WebGL
- Actualizar drivers de tarjeta gráfica
- Usar \`chrome://gpu\` para diagnosticar

## 🤝 Contribuir

1. Fork el proyecto
2. Crear rama feature (\`git checkout -b feature/nueva-funcionalidad\`)
3. Commit cambios (\`git commit -m 'Añadir nueva funcionalidad'\`)
4. Push a la rama (\`git push origin feature/nueva-funcionalidad\`)
5. Abrir Pull Request

## 📄 Licencia

ISC License - Consulta el archivo \`package.json\` para más detalles.

## 🙏 Reconocimientos

- **Three.js** - Por la increíble biblioteca 3D
- **Vite** - Por la experiencia de desarrollo fluida
- **Express** - Por el framework web robusto

---

**¡Disfruta creando experiencias 3D increíbles! 🎨✨**
