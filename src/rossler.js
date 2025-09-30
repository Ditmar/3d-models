import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

class RosslerAttractor {
    constructor() {
        // Parámetros del sistema de Rössler
        this.a = 0.2;
        this.b = 0.2;
        this.c = 5.7;
        this.dt = 0.01;
        this.speed = 1.0;

        // Estado actual
        this.x = 1.0;
        this.y = 1.0;
        this.z = 1.0;

        // Variables de control
        this.isPaused = false;
        this.maxTrailLength = 3000;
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

        // Crear escena
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x0f1419);

        // Crear cámara
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(30, 20, 30);

        // Crear renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x0f1419, 1);

        // Añadir canvas al DOM
        const container = document.getElementById('canvas-container');
        container.appendChild(this.renderer.domElement);

        // Crear controles de órbita
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxDistance = 150;
        this.controls.minDistance = 5;

        // Configurar la trayectoria
        this.setupTrail();

        // Añadir luces
        this.addLights();

        // Añadir ejes de referencia
        this.addAxes();

        console.log('🌊 Atractor de Rössler inicializado');
    }

    setupTrail() {
        // Crear geometría para la trayectoria
        this.trailGeometry = new THREE.BufferGeometry();

        // Inicializar arrays para posiciones y colores
        const positions = new Float32Array(this.maxTrailLength * 3);
        const colors = new Float32Array(this.maxTrailLength * 3);

        this.trailGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.trailGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

        // Material para la línea con colores por vértice
        this.trailMaterial = new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.9,
            linewidth: 2
        });

        // Crear la línea
        this.trailMesh = new THREE.Line(this.trailGeometry, this.trailMaterial);
        this.scene.add(this.trailMesh);

        // Punto actual (esfera pequeña)
        const pointGeometry = new THREE.SphereGeometry(0.3, 8, 6);
        const pointMaterial = new THREE.MeshPhongMaterial({
            color: 0x38ef7d,
            emissive: 0x38ef7d,
            emissiveIntensity: 0.4
        });

        this.currentPoint = new THREE.Mesh(pointGeometry, pointMaterial);
        this.scene.add(this.currentPoint);
    }

    addLights() {
        // Luz ambiente
        const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(ambientLight);

        // Luz direccional
        const directionalLight = new THREE.DirectionalLight(0x38ef7d, 0.7);
        directionalLight.position.set(30, 30, 30);
        this.scene.add(directionalLight);

        // Luz puntual en el centro
        const pointLight = new THREE.PointLight(0x11998e, 0.4, 80);
        pointLight.position.set(0, 0, 10);
        this.scene.add(pointLight);

        // Luz adicional para crear ambiente
        const pointLight2 = new THREE.PointLight(0x2d1b69, 0.2, 60);
        pointLight2.position.set(-10, -10, -5);
        this.scene.add(pointLight2);
    }

    addAxes() {
        // Crear ejes de referencia más sutiles
        const axesGroup = new THREE.Group();

        // Eje X
        const xGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-20, 0, 0),
            new THREE.Vector3(20, 0, 0)
        ]);
        const xMaterial = new THREE.LineBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.2 });
        const xAxis = new THREE.Line(xGeometry, xMaterial);
        axesGroup.add(xAxis);

        // Eje Y
        const yGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, -20, 0),
            new THREE.Vector3(0, 20, 0)
        ]);
        const yMaterial = new THREE.LineBasicMaterial({ color: 0x38ef7d, transparent: true, opacity: 0.2 });
        const yAxis = new THREE.Line(yGeometry, yMaterial);
        axesGroup.add(yAxis);

        // Eje Z
        const zGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, -10),
            new THREE.Vector3(0, 0, 30)
        ]);
        const zMaterial = new THREE.LineBasicMaterial({ color: 0x11998e, transparent: true, opacity: 0.2 });
        const zAxis = new THREE.Line(zGeometry, zMaterial);
        axesGroup.add(zAxis);

        this.scene.add(axesGroup);
    }

    // Ecuaciones diferenciales de Rössler
    rosslerSystem(x, y, z) {
        const dx = -y - z;
        const dy = x + this.a * y;
        const dz = this.b + z * (x - this.c);

        return { dx, dy, dz };
    }

    // Método de integración Runge-Kutta de 4º orden
    rungeKutta4(x, y, z, dt) {
        const k1 = this.rosslerSystem(x, y, z);
        const k2 = this.rosslerSystem(
            x + dt * k1.dx / 2,
            y + dt * k1.dy / 2,
            z + dt * k1.dz / 2
        );
        const k3 = this.rosslerSystem(
            x + dt * k2.dx / 2,
            y + dt * k2.dy / 2,
            z + dt * k2.dz / 2
        );
        const k4 = this.rosslerSystem(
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

            // Color basado en la posición radial y tiempo para crear efecto espiral
            const radius = Math.sqrt(point.x * point.x + point.y * point.y);
            const angle = Math.atan2(point.y, point.x);
            const normalizedRadius = Math.min(radius / 15, 1);
            const age = (this.currentTime - point.time) / (this.maxTrailLength * this.dt);
            const opacity = Math.max(0.1, 1 - age);

            // Gradiente de color espiral verde-azul-morado
            colors[index] = (0.2 + 0.8 * Math.sin(angle + point.z * 0.1)) * opacity; // Rojo
            colors[index + 1] = (0.9 - normalizedRadius * 0.5) * opacity; // Verde
            colors[index + 2] = (0.5 + 0.5 * Math.cos(angle + point.z * 0.1)) * opacity; // Azul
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

            // Hacer que el punto actual pulse
            const pulse = 1 + 0.3 * Math.sin(this.currentTime * 10);
            this.currentPoint.scale.setScalar(pulse);
        }
    }

    setupUI() {
        // Controles de parámetros
        const aSlider = document.getElementById('a-param');
        const bSlider = document.getElementById('b-param');
        const cSlider = document.getElementById('c-param');
        const speedSlider = document.getElementById('speed');
        const trailSlider = document.getElementById('trail-length');
        const resetButton = document.getElementById('reset-button');

        aSlider.addEventListener('input', (e) => {
            this.a = parseFloat(e.target.value);
            document.getElementById('a-value').textContent = this.a.toFixed(2);
        });

        bSlider.addEventListener('input', (e) => {
            this.b = parseFloat(e.target.value);
            document.getElementById('b-value').textContent = this.b.toFixed(2);
        });

        cSlider.addEventListener('input', (e) => {
            this.c = parseFloat(e.target.value);
            document.getElementById('c-value').textContent = this.c.toFixed(1);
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

        console.log('🔄 Sistema de Rössler reiniciado');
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

        // Actualizar sistema de Rössler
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
        link.download = `rossler_attractor_${Date.now()}.png`;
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

        console.log('🧹 Atractor de Rössler limpiado');
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    const app = new RosslerAttractor();

    // Limpiar cuando se cierre la página
    window.addEventListener('beforeunload', () => {
        app.dispose();
    });
});

export default RosslerAttractor;