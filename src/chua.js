import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

class ChuaAttractor {
    constructor() {
        // Parámetros del circuito de Chua
        this.alpha = 15.6;  // Parámetro α
        this.beta = 28.0;   // Parámetro β
        this.m0 = -1.14;    // Pendiente exterior del diodo de Chua
        this.m1 = -0.71;    // Pendiente interior del diodo de Chua
        this.dt = 0.005;    // Paso de tiempo más pequeño para mayor precisión
        this.speed = 1.0;

        // Estado actual del circuito (voltajes)
        this.x = 0.1;  // Voltaje del condensador C1
        this.y = 0.1;  // Voltaje del condensador C2
        this.z = 0.1;  // Corriente del inductor L

        // Variables de control
        this.isPaused = false;
        this.maxTrailLength = 2500;
        this.currentTime = 0;
        this.pointCount = 0;
        this.infoVisible = true;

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

        // Estados del circuito
        this.circuitStates = ['Normal', 'Transiente', 'Caótico', 'Limitado'];
        this.currentState = 0;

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
        this.scene.background = new THREE.Color(0x1a1a2e);

        // Crear cámara
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(25, 15, 25);

        // Crear renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x1a1a2e, 1);

        // Añadir canvas al DOM
        const container = document.getElementById('canvas-container');
        container.appendChild(this.renderer.domElement);

        // Crear controles de órbita
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxDistance = 100;
        this.controls.minDistance = 5;

        // Configurar la trayectoria
        this.setupTrail();

        // Añadir luces
        this.addLights();

        // Añadir ejes de referencia
        this.addAxes();

        // Añadir representación del circuito
        this.addCircuitElements();

        console.log('⚡ Circuito de Chua inicializado');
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
            opacity: 0.85,
            linewidth: 2
        });

        // Crear la línea
        this.trailMesh = new THREE.Line(this.trailGeometry, this.trailMaterial);
        this.scene.add(this.trailMesh);

        // Punto actual (esfera pequeña que representa el estado del circuito)
        const pointGeometry = new THREE.SphereGeometry(0.4, 10, 8);
        const pointMaterial = new THREE.MeshPhongMaterial({
            color: 0xf093fb,
            emissive: 0xf093fb,
            emissiveIntensity: 0.5
        });

        this.currentPoint = new THREE.Mesh(pointGeometry, pointMaterial);
        this.scene.add(this.currentPoint);
    }

    addLights() {
        // Luz ambiente
        const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(ambientLight);

        // Luz direccional principal
        const directionalLight = new THREE.DirectionalLight(0xf093fb, 0.8);
        directionalLight.position.set(30, 30, 30);
        this.scene.add(directionalLight);

        // Luz puntual que simula la "energía" del circuito
        const pointLight = new THREE.PointLight(0x667eea, 0.5, 60);
        pointLight.position.set(0, 0, 0);
        this.scene.add(pointLight);

        // Luz adicional para crear ambiente eléctrico
        const pointLight2 = new THREE.PointLight(0x764ba2, 0.3, 40);
        pointLight2.position.set(-10, -10, 5);
        this.scene.add(pointLight2);
    }

    addAxes() {
        // Crear ejes de referencia con etiquetas del circuito
        const axesGroup = new THREE.Group();

        // Eje X (Voltaje C1)
        const xGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-15, 0, 0),
            new THREE.Vector3(15, 0, 0)
        ]);
        const xMaterial = new THREE.LineBasicMaterial({ color: 0xff6b6b, transparent: true, opacity: 0.3 });
        const xAxis = new THREE.Line(xGeometry, xMaterial);
        axesGroup.add(xAxis);

        // Eje Y (Voltaje C2)
        const yGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, -15, 0),
            new THREE.Vector3(0, 15, 0)
        ]);
        const yMaterial = new THREE.LineBasicMaterial({ color: 0xf093fb, transparent: true, opacity: 0.3 });
        const yAxis = new THREE.Line(yGeometry, yMaterial);
        axesGroup.add(yAxis);

        // Eje Z (Corriente L)
        const zGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, -10),
            new THREE.Vector3(0, 0, 20)
        ]);
        const zMaterial = new THREE.LineBasicMaterial({ color: 0x667eea, transparent: true, opacity: 0.3 });
        const zAxis = new THREE.Line(zGeometry, zMaterial);
        axesGroup.add(zAxis);

        this.scene.add(axesGroup);
    }

    addCircuitElements() {
        // Añadir elementos visuales que representen componentes del circuito
        const elementsGroup = new THREE.Group();

        // Condensador C1 (cubo semitransparente)
        const c1Geometry = new THREE.BoxGeometry(2, 0.5, 0.5);
        const c1Material = new THREE.MeshPhongMaterial({
            color: 0xff6b6b,
            transparent: true,
            opacity: 0.3
        });
        const c1 = new THREE.Mesh(c1Geometry, c1Material);
        c1.position.set(8, 0, 0);
        elementsGroup.add(c1);

        // Condensador C2
        const c2Geometry = new THREE.BoxGeometry(0.5, 2, 0.5);
        const c2Material = new THREE.MeshPhongMaterial({
            color: 0xf093fb,
            transparent: true,
            opacity: 0.3
        });
        const c2 = new THREE.Mesh(c2Geometry, c2Material);
        c2.position.set(0, 8, 0);
        elementsGroup.add(c2);

        // Inductor L (toro que representa la bobina)
        const lGeometry = new THREE.TorusGeometry(1.5, 0.3, 8, 16);
        const lMaterial = new THREE.MeshPhongMaterial({
            color: 0x667eea,
            transparent: true,
            opacity: 0.4
        });
        const inductor = new THREE.Mesh(lGeometry, lMaterial);
        inductor.position.set(0, 0, 10);
        inductor.rotation.x = Math.PI / 2;
        elementsGroup.add(inductor);

        this.scene.add(elementsGroup);
    }

    // Función no lineal del diodo de Chua
    chuaFunction(x) {
        return this.m1 * x + 0.5 * (this.m0 - this.m1) * (Math.abs(x + 1) - Math.abs(x - 1));
    }

    // Ecuaciones diferenciales del circuito de Chua
    chuaSystem(x, y, z) {
        const f_x = this.chuaFunction(x);

        const dx = this.alpha * (y - x - f_x);
        const dy = x - y + z;
        const dz = -this.beta * y;

        return { dx, dy, dz };
    }

    // Método de integración Runge-Kutta de 4º orden
    rungeKutta4(x, y, z, dt) {
        const k1 = this.chuaSystem(x, y, z);
        const k2 = this.chuaSystem(
            x + dt * k1.dx / 2,
            y + dt * k1.dy / 2,
            z + dt * k1.dz / 2
        );
        const k3 = this.chuaSystem(
            x + dt * k2.dx / 2,
            y + dt * k2.dy / 2,
            z + dt * k2.dz / 2
        );
        const k4 = this.chuaSystem(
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

        // Detectar estado del circuito basado en la magnitud
        const magnitude = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
        if (magnitude > 15) this.currentState = 3; // Limitado
        else if (magnitude > 10) this.currentState = 2; // Caótico
        else if (magnitude > 3) this.currentState = 1; // Transiente
        else this.currentState = 0; // Normal

        // Añadir punto a la trayectoria
        this.trailPoints.push({
            x: this.x,
            y: this.y,
            z: this.z,
            time: this.currentTime,
            magnitude: magnitude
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

            // Color basado en la función no lineal y la energía del circuito
            const nonLinear = this.chuaFunction(point.x);
            const energy = point.magnitude / 15; // Normalizar energía
            const age = (this.currentTime - point.time) / (this.maxTrailLength * this.dt);
            const opacity = Math.max(0.1, 1 - age);

            // Gradiente de color que representa el estado eléctrico
            colors[index] = (0.9 + 0.1 * Math.sin(nonLinear)) * opacity * energy; // Rojo
            colors[index + 1] = (0.5 + 0.5 * Math.cos(point.z * 0.1)) * opacity; // Verde
            colors[index + 2] = (0.8 + 0.2 * Math.sin(energy * Math.PI)) * opacity; // Azul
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

            // Hacer que el punto actual pulse según la energía del circuito
            const energy = Math.sqrt(this.x * this.x + this.y * this.y + this.z * this.z);
            const pulse = 1 + 0.5 * Math.sin(this.currentTime * 15) * (energy / 10);
            this.currentPoint.scale.setScalar(Math.max(0.5, pulse));

            // Cambiar color según el estado
            const stateColors = [0x00ff00, 0xffff00, 0xff6600, 0xff0000];
            this.currentPoint.material.color.setHex(stateColors[this.currentState]);
        }
    }

    setupUI() {
        // Controles de parámetros
        const alphaSlider = document.getElementById('alpha-param');
        const betaSlider = document.getElementById('beta-param');
        const m0Slider = document.getElementById('m0-param');
        const m1Slider = document.getElementById('m1-param');
        const speedSlider = document.getElementById('speed');
        const trailSlider = document.getElementById('trail-length');
        const resetButton = document.getElementById('reset-button');
        const toggleInfoButton = document.getElementById('toggle-info');

        alphaSlider.addEventListener('input', (e) => {
            this.alpha = parseFloat(e.target.value);
            document.getElementById('alpha-value').textContent = this.alpha.toFixed(2);
        });

        betaSlider.addEventListener('input', (e) => {
            this.beta = parseFloat(e.target.value);
            document.getElementById('beta-value').textContent = this.beta.toFixed(2);
        });

        m0Slider.addEventListener('input', (e) => {
            this.m0 = parseFloat(e.target.value);
            document.getElementById('m0-value').textContent = this.m0.toFixed(2);
        });

        m1Slider.addEventListener('input', (e) => {
            this.m1 = parseFloat(e.target.value);
            document.getElementById('m1-value').textContent = this.m1.toFixed(2);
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

        toggleInfoButton.addEventListener('click', () => {
            this.toggleCircuitInfo();
        });
    }

    toggleCircuitInfo() {
        const infoPanel = document.querySelector('.circuit-info');
        this.infoVisible = !this.infoVisible;
        infoPanel.style.display = this.infoVisible ? 'block' : 'none';
    }

    resetSystem() {
        // Reiniciar condiciones iniciales con pequeña variación aleatoria
        this.x = 0.1 + (Math.random() - 0.5) * 0.05;
        this.y = 0.1 + (Math.random() - 0.5) * 0.05;
        this.z = 0.1 + (Math.random() - 0.5) * 0.05;

        this.currentTime = 0;
        this.trailPoints = [];
        this.pointCount = 0;
        this.currentState = 0;

        console.log('🔄 Circuito de Chua reiniciado');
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
        document.getElementById('circuit-state').textContent = this.circuitStates[this.currentState];
    }

    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());

        // Actualizar sistema de Chua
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
                    console.log(`⏸️ Circuito ${this.isPaused ? 'pausado' : 'activo'}`);
                    break;
                case 'KeyR':
                    this.resetSystem();
                    break;
                case 'KeyS':
                    this.saveScreenshot();
                    break;
                case 'KeyI':
                    this.toggleCircuitInfo();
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
        link.download = `chua_circuit_${Date.now()}.png`;
        link.href = this.renderer.domElement.toDataURL();
        link.click();
        console.log('📸 Captura del circuito guardada');
    }

    dispose() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        if (this.renderer) {
            this.renderer.dispose();
        }

        console.log('🧹 Circuito de Chua limpiado');
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    const app = new ChuaAttractor();

    // Limpiar cuando se cierre la página
    window.addEventListener('beforeunload', () => {
        app.dispose();
    });
});

export default ChuaAttractor;