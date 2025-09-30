import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

class LorenzAttractor {
    constructor() {
        // Parámetros del sistema de Lorenz
        this.sigma = 10.0;
        this.rho = 28.0;
        this.beta = 2.667;
        this.dt = 0.01;
        this.speed = 1.0;

        // Estado actual
        this.x = 1.0;
        this.y = 1.0;
        this.z = 1.0;

        // Variables de control
        this.isPaused = false;
        this.maxTrailLength = 2000;
        this.currentTime = 0;
        this.pointCount = 0;

        // Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.animationId = null;

        // Visualización
        this.trailPoints = [];
        this.trailGeometry = null;
        this.trailMaterial = null;
        this.trailMesh = null;
        this.currentPoint = null;

        // Performance monitoring
        this.lastTime = 0;
        this.frameCount = 0;
        this.fps = 60;

        this.init();
        this.setupUI();
        this.animate();
        this.addEventListeners();
    }

    init() {
        // Ocultar loading
        const loading = document.getElementById('loading');
        if (loading) loading.style.display = 'none';

        // Crear escena con fondo más oscuro para mejor contraste
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x050508);

        // Crear cámara
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(50, 30, 50);

        // Crear renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x0a0a0f, 1);

        // Añadir canvas al DOM
        const container = document.getElementById('canvas-container');
        container.appendChild(this.renderer.domElement);

        // Crear controles de órbita
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxDistance = 200;
        this.controls.minDistance = 10;

        // Configurar la trayectoria
        this.setupTrail();

        // Añadir luces
        this.addLights();

        // Añadir ejes de referencia
        this.addAxes();

        console.log('🌀 Atractor de Lorenz inicializado');
    }

    setupTrail() {
        // Crear geometría para la trayectoria
        this.trailGeometry = new THREE.BufferGeometry();

        // Inicializar arrays para posiciones y colores
        const positions = new Float32Array(this.maxTrailLength * 3);
        const colors = new Float32Array(this.maxTrailLength * 3);

        this.trailGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.trailGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        // Material para la línea con colores por vértice - más visible
        this.trailMaterial = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.95,
            linewidth: 3
        });

        // Crear la línea
        this.trailMesh = new THREE.Line(this.trailGeometry, this.trailMaterial);
        this.scene.add(this.trailMesh);

        // Punto actual (esfera pequeña)
        const pointGeometry = new THREE.SphereGeometry(0.5, 8, 6);
        const pointMaterial = new THREE.MeshPhongMaterial({
            color: 0x64ffda,
            emissive: 0x64ffda,
            emissiveIntensity: 0.3
        });

        this.currentPoint = new THREE.Mesh(pointGeometry, pointMaterial);
        this.scene.add(this.currentPoint);
    }

    addLights() {
        // Luz ambiente más intensa para iluminar mejor la trayectoria
        const ambientLight = new THREE.AmbientLight(0x606060, 0.6);
        this.scene.add(ambientLight);

        // Luz direccional principal más brillante
        const directionalLight = new THREE.DirectionalLight(0x64ffda, 0.8);
        directionalLight.position.set(50, 50, 50);
        this.scene.add(directionalLight);

        // Luz puntual en el centro con más intensidad
        const pointLight = new THREE.PointLight(0xff6b6b, 0.5, 120);
        pointLight.position.set(0, 0, 25);
        this.scene.add(pointLight);

        // Luz adicional para resaltar los colores
        const accentLight = new THREE.PointLight(0x64ffda, 0.4, 80);
        accentLight.position.set(-25, 25, -25);
        this.scene.add(accentLight);
    }

    addAxes() {
        // Crear ejes de referencia
        const axesGroup = new THREE.Group();

        // Eje X (rojo)
        const xGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-30, 0, 0),
            new THREE.Vector3(30, 0, 0)
        ]);
        const xMaterial = new THREE.LineBasicMaterial({ color: 0xff4444, transparent: true, opacity: 0.3 });
        const xAxis = new THREE.Line(xGeometry, xMaterial);
        axesGroup.add(xAxis);

        // Eje Y (verde)
        const yGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, -30, 0),
            new THREE.Vector3(0, 30, 0)
        ]);
        const yMaterial = new THREE.LineBasicMaterial({ color: 0x44ff44, transparent: true, opacity: 0.3 });
        const yAxis = new THREE.Line(yGeometry, yMaterial);
        axesGroup.add(yAxis);

        // Eje Z (azul)
        const zGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, 0),
            new THREE.Vector3(0, 0, 50)
        ]);
        const zMaterial = new THREE.LineBasicMaterial({ color: 0x4444ff, transparent: true, opacity: 0.3 });
        const zAxis = new THREE.Line(zGeometry, zMaterial);
        axesGroup.add(zAxis);

        this.scene.add(axesGroup);
    }

    // Ecuaciones diferenciales de Lorenz
    lorenzSystem(x, y, z) {
        const dx = this.sigma * (y - x);
        const dy = x * (this.rho - z) - y;
        const dz = x * y - this.beta * z;

        return { dx, dy, dz };
    }

    // Método de integración Runge-Kutta de 4º orden
    rungeKutta4(x, y, z, dt) {
        const k1 = this.lorenzSystem(x, y, z);
        const k2 = this.lorenzSystem(
            x + dt * k1.dx / 2,
            y + dt * k1.dy / 2,
            z + dt * k1.dz / 2
        );
        const k3 = this.lorenzSystem(
            x + dt * k2.dx / 2,
            y + dt * k2.dy / 2,
            z + dt * k2.dz / 2
        );
        const k4 = this.lorenzSystem(
            x + dt * k3.dx,
            y + dt * k3.dy,
            z + dt * k3.dz
        );

        return {
            dx: (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx) / 6,
            dy: (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy) / 6,
            dz: (k1.dz + 2 * k2.dz + 2 * k3.dz + k4.dz) / 6
        };
    }

    updateSystem() {
        if (this.isPaused) return;

        // Calcular siguiente punto usando Runge-Kutta
        const derivatives = this.rungeKutta4(this.x, this.y, this.z, this.dt * this.speed);

        this.x += derivatives.dx * this.dt * this.speed;
        this.y += derivatives.dy * this.dt * this.speed;
        this.z += derivatives.dz * this.dt * this.speed;

        // Añadir punto a la trayectoria
        this.trailPoints.push({
            x: this.x,
            y: this.y,
            z: this.z,
            time: this.currentTime
        });

        // Limitar longitud de la trayectoria
        if (this.trailPoints.length > this.maxTrailLength) {
            this.trailPoints.shift();
        }

        this.updateTrailVisualization();
        this.updateCurrentPoint();

        this.currentTime += this.dt * this.speed;
        this.pointCount = this.trailPoints.length;
    }

    updateTrailVisualization() {
        if (this.trailPoints.length < 2) return;

        const positions = this.trailGeometry.attributes.position.array;
        const colors = this.trailGeometry.attributes.color.array;

        // Actualizar posiciones y colores
        for (let i = 0; i < this.trailPoints.length; i++) {
            const point = this.trailPoints[i];
            const index = i * 3;

            positions[index] = point.x;
            positions[index + 1] = point.y;
            positions[index + 2] = point.z;

            // Color basado en la altura (z), posición y tiempo - más vibrante
            const normalizedZ = Math.max(0, Math.min(1, (point.z / 40) + 0.5));
            const age = (this.currentTime - point.time) / (this.maxTrailLength * this.dt);
            const opacity = Math.max(0.3, 1 - age); // Opacidad mínima del 30%

            // Crear gradiente más vibrante basado en la posición en el atractor
            const radius = Math.sqrt(point.x * point.x + point.y * point.y);
            const normalizedRadius = Math.min(radius / 30, 1);

            // Colores más brillantes y saturados
            colors[index] = (0.8 + 0.4 * Math.sin(normalizedZ * Math.PI * 2)) * opacity; // Rojo más intenso
            colors[index + 1] = (0.6 + 0.6 * Math.cos(normalizedRadius * Math.PI)) * opacity; // Verde más brillante
            colors[index + 2] = (0.9 + 0.3 * Math.sin(normalizedZ * Math.PI + point.time * 0.1)) * opacity; // Azul más vibrante
        }

        // Ocultar puntos no utilizados
        for (let i = this.trailPoints.length; i < this.maxTrailLength; i++) {
            const index = i * 3;
            positions[index] = 0;
            positions[index + 1] = 0;
            positions[index + 2] = 0;
            colors[index] = 0;
            colors[index + 1] = 0;
            colors[index + 2] = 0;
        }

        this.trailGeometry.setDrawRange(0, this.trailPoints.length);
        this.trailGeometry.attributes.position.needsUpdate = true;
        this.trailGeometry.attributes.color.needsUpdate = true;
    }

    updateCurrentPoint() {
        if (this.currentPoint) {
            this.currentPoint.position.set(this.x, this.y, this.z);
        }
    }

    setupUI() {
        // Controles de parámetros
        const sigmaSlider = document.getElementById('sigma');
        const rhoSlider = document.getElementById('rho');
        const betaSlider = document.getElementById('beta');
        const speedSlider = document.getElementById('speed');
        const trailSlider = document.getElementById('trail-length');
        const resetButton = document.getElementById('reset-button');

        sigmaSlider.addEventListener('input', (e) => {
            this.sigma = parseFloat(e.target.value);
            document.getElementById('sigma-value').textContent = this.sigma.toFixed(1);
        });

        rhoSlider.addEventListener('input', (e) => {
            this.rho = parseFloat(e.target.value);
            document.getElementById('rho-value').textContent = this.rho.toFixed(1);
        });

        betaSlider.addEventListener('input', (e) => {
            this.beta = parseFloat(e.target.value);
            document.getElementById('beta-value').textContent = this.beta.toFixed(2);
        });

        speedSlider.addEventListener('input', (e) => {
            this.speed = parseFloat(e.target.value);
            document.getElementById('speed-value').textContent = this.speed.toFixed(1);
        });

        trailSlider.addEventListener('input', (e) => {
            this.maxTrailLength = parseInt(e.target.value);
            document.getElementById('trail-value').textContent = this.maxTrailLength;
            this.resetSystem();
        });

        resetButton.addEventListener('click', () => {
            this.resetSystem();
        });
    }

    resetSystem() {
        // Reiniciar condiciones iniciales con pequeña variación aleatoria
        this.x = 1.0 + (Math.random() - 0.5) * 0.1;
        this.y = 1.0 + (Math.random() - 0.5) * 0.1;
        this.z = 1.0 + (Math.random() - 0.5) * 0.1;

        this.currentTime = 0;
        this.trailPoints = [];
        this.pointCount = 0;

        console.log('🔄 Sistema de Lorenz reiniciado');
    }

    updateStats() {
        const now = performance.now();
        this.frameCount++;

        if (now - this.lastTime >= 1000) {
            this.fps = Math.round(this.frameCount * 1000 / (now - this.lastTime));
            this.frameCount = 0;
            this.lastTime = now;

            document.getElementById('fps').textContent = this.fps;
        }

        document.getElementById('point-count').textContent = this.pointCount;
        document.getElementById('time').textContent = this.currentTime.toFixed(2) + 's';
    }

    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());

        // Actualizar sistema de Lorenz
        this.updateSystem();

        // Actualizar controles
        if (this.controls) {
            this.controls.update();
        }

        // Actualizar estadísticas
        this.updateStats();

        // Renderizar
        this.renderer.render(this.scene, this.camera);
    }

    addEventListeners() {
        // Redimensionar ventana
        window.addEventListener('resize', () => this.onWindowResize());

        // Teclas
        window.addEventListener('keydown', (event) => {
            switch (event.code) {
                case 'KeyP':
                    this.isPaused = !this.isPaused;
                    console.log(`⏸️ Sistema ${this.isPaused ? 'pausado' : 'reanudado'}`);
                    break;
                case 'KeyR':
                    this.resetSystem();
                    break;
                case 'KeyS':
                    this.saveScreenshot();
                    break;
            }
        });
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    saveScreenshot() {
        const link = document.createElement('a');
        link.download = `lorenz_attractor_${Date.now()}.png`;
        link.href = this.renderer.domElement.toDataURL();
        link.click();
        console.log('📸 Captura guardada');
    }

    dispose() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        if (this.renderer) {
            this.renderer.dispose();
        }

        console.log('🧹 Atractor de Lorenz limpiado');
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    const app = new LorenzAttractor();

    // Limpiar cuando se cierre la página
    window.addEventListener('beforeunload', () => {
        app.dispose();
    });
});

export default LorenzAttractor;