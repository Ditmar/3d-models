import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

class VectorFieldSystem {
    constructor() {
        // Parámetros del campo vectorial
        this.fieldType = 'magnetic'; // magnetic, gravitational, vortex, wave
        this.intensity = 2.0;
        this.frequency = 0.5;
        this.scale = 10.0;
        this.speed = 1.0;

        // Parámetros del sistema de partículas
        this.particleCount = 5000;
        this.particleSize = 1; // Tamaño más equilibrado
        this.particleLifetime = 100;
        this.opacity = 0.8;

        // Variables de control
        this.isPaused = false;
        this.showFieldLines = false;
        this.currentTime = 0;
        this.dt = 0.016; // ~60fps

        // Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.animationId = null;

        // Sistema de partículas
        this.particles = [];
        this.particleGeometry = null;
        this.particleMaterial = null;
        this.particleSystem = null;

        // Líneas de campo
        this.fieldLines = [];
        this.fieldLinesGroup = null;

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
        this.scene.background = new THREE.Color(0x050510);

        // Crear cámara
        this.camera = new THREE.PerspectiveCamera(
            75,
            window.innerWidth / window.innerHeight,
            0.1,
            1000
        );
        this.camera.position.set(40, 30, 40);

        // Crear renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x050510, 1);

        // Añadir canvas al DOM
        const container = document.getElementById('canvas-container');
        container.appendChild(this.renderer.domElement);

        // Crear controles de órbita
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxDistance = 150;
        this.controls.minDistance = 10;

        // Configurar sistema de partículas
        this.setupParticleSystem();

        // Añadir luces
        this.addLights();

        // Añadir ejes de referencia
        this.addAxes();

        // Crear líneas de campo
        this.createFieldLines();

        console.log('🌪️ Sistema de Campo Vectorial inicializado');
    }

    setupParticleSystem() {
        // Inicializar partículas
        this.particles = [];

        for (let i = 0; i < this.particleCount; i++) {
            this.particles.push({
                position: new THREE.Vector3(
                    (Math.random() - 0.5) * 40,
                    (Math.random() - 0.5) * 40,
                    (Math.random() - 0.5) * 40
                ),
                velocity: new THREE.Vector3(0, 0, 0),
                life: Math.random() * this.particleLifetime,
                maxLife: this.particleLifetime,
                trail: []
            });
        }

        // Crear geometría para las partículas
        this.particleGeometry = new THREE.BufferGeometry();
        const positions = new Float32Array(this.particleCount * 3);
        const colors = new Float32Array(this.particleCount * 3);
        const sizes = new Float32Array(this.particleCount);

        // Inicializar arrays
        for (let i = 0; i < this.particleCount; i++) {
            const i3 = i * 3;
            positions[i3] = this.particles[i].position.x;
            positions[i3 + 1] = this.particles[i].position.y;
            positions[i3 + 2] = this.particles[i].position.z;

            colors[i3] = 1.0;
            colors[i3 + 1] = 1.0;
            colors[i3 + 2] = 1.0;

            sizes[i] = this.particleSize;
        }

        this.particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        this.particleGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
        this.particleGeometry.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

        // Crear textura circular para las partículas
        const canvas = document.createElement('canvas');
        canvas.width = 64;
        canvas.height = 64;
        const context = canvas.getContext('2d');

        // Crear gradiente radial para partícula suave
        const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
        gradient.addColorStop(0, 'rgba(255, 255, 255, 1)');
        gradient.addColorStop(0.3, 'rgba(255, 255, 255, 0.8)');
        gradient.addColorStop(0.7, 'rgba(255, 255, 255, 0.3)');
        gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

        context.fillStyle = gradient;
        context.fillRect(0, 0, 64, 64);

        const particleTexture = new THREE.CanvasTexture(canvas);

        // Material para las partículas con textura personalizada
        this.particleMaterial = new THREE.PointsMaterial({
            size: this.particleSize * 1.5, // Multiplicador más moderado
            vertexColors: true,
            transparent: true,
            opacity: this.opacity,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true,
            map: particleTexture, // Usar textura personalizada
            alphaTest: 0.1
        });

        // Sistema de partículas
        this.particleSystem = new THREE.Points(this.particleGeometry, this.particleMaterial);
        this.scene.add(this.particleSystem);
    }

    // Diferentes tipos de campos vectoriales
    getVectorField(x, y, z, t) {
        const field = new THREE.Vector3();

        switch (this.fieldType) {
            case 'magnetic':
                // Campo magnético tipo dipolo
                const r = Math.sqrt(x * x + y * y + z * z);
                if (r > 0.1) {
                    field.x = this.intensity * (3 * x * z) / Math.pow(r, 5);
                    field.y = this.intensity * (3 * y * z) / Math.pow(r, 5);
                    field.z = this.intensity * (2 * z * z - x * x - y * y) / Math.pow(r, 5);
                }
                break;

            case 'gravitational':
                // Campo gravitacional central con perturbaciones
                const rg = Math.sqrt(x * x + y * y + z * z);
                if (rg > 0.1) {
                    const strength = this.intensity / (rg * rg);
                    field.x = -strength * x / rg;
                    field.y = -strength * y / rg;
                    field.z = -strength * z / rg;

                    // Añadir perturbaciones
                    field.x += 0.3 * Math.sin(this.frequency * t + y * 0.1);
                    field.y += 0.3 * Math.cos(this.frequency * t + x * 0.1);
                }
                break;

            case 'vortex':
                // Campo de vórtice con componente vertical
                const rv = Math.sqrt(x * x + y * y);
                if (rv > 0.1) {
                    field.x = -this.intensity * y / rv;
                    field.y = this.intensity * x / rv;
                    field.z = this.intensity * 0.5 * Math.sin(rv * 0.2 - this.frequency * t);
                }
                break;

            case 'wave':
                // Campo ondulatorio
                field.x = this.intensity * Math.sin(x * 0.3 + this.frequency * t) * Math.cos(y * 0.3);
                field.y = this.intensity * Math.cos(x * 0.3 + this.frequency * t) * Math.sin(y * 0.3);
                field.z = this.intensity * 0.5 * Math.sin(z * 0.4 + this.frequency * t * 0.5);
                break;
        }

        return field.multiplyScalar(this.scale * 0.1);
    }

    updateParticles() {
        if (this.isPaused) return;

        const positions = this.particleGeometry.attributes.position.array;
        const colors = this.particleGeometry.attributes.color.array;
        const sizes = this.particleGeometry.attributes.size.array;

        for (let i = 0; i < this.particleCount; i++) {
            const particle = this.particles[i];
            const i3 = i * 3;

            // Obtener campo vectorial en la posición de la partícula
            const field = this.getVectorField(
                particle.position.x,
                particle.position.y,
                particle.position.z,
                this.currentTime
            );

            // Actualizar velocidad basada en el campo
            particle.velocity.add(field.multiplyScalar(this.dt * this.speed));

            // Añadir amortiguamiento
            particle.velocity.multiplyScalar(0.99);

            // Actualizar posición
            particle.position.add(particle.velocity.clone().multiplyScalar(this.dt));

            // Actualizar tiempo de vida
            particle.life += 1;

            // Reiniciar partícula si excede el tiempo de vida o sale de los límites
            const maxDistance = 50;
            if (particle.life > particle.maxLife ||
                particle.position.length() > maxDistance) {

                // Reiniciar en posición aleatoria
                particle.position.set(
                    (Math.random() - 0.5) * 30,
                    (Math.random() - 0.5) * 30,
                    (Math.random() - 0.5) * 30
                );
                particle.velocity.set(0, 0, 0);
                particle.life = 0;
            }

            // Actualizar arrays de geometría
            positions[i3] = particle.position.x;
            positions[i3 + 1] = particle.position.y;
            positions[i3 + 2] = particle.position.z;

            // Color basado en velocidad y posición
            const speed = particle.velocity.length();
            const normalizedLife = 1 - (particle.life / particle.maxLife);

            colors[i3] = Math.min(1, speed * 2 + 0.3) * normalizedLife; // Rojo
            colors[i3 + 1] = Math.min(1, speed + 0.5) * normalizedLife; // Verde  
            colors[i3 + 2] = Math.min(1, 1.5 - speed + 0.4) * normalizedLife; // Azul

            // Tamaño basado en velocidad con mayor variación
            sizes[i] = this.particleSize * (0.8 + speed * 1.2) * normalizedLife;
        }

        // Marcar para actualización
        this.particleGeometry.attributes.position.needsUpdate = true;
        this.particleGeometry.attributes.color.needsUpdate = true;
        this.particleGeometry.attributes.size.needsUpdate = true;
    }

    createFieldLines() {
        this.fieldLinesGroup = new THREE.Group();
        this.fieldLines = [];

        // Crear líneas de campo para visualización
        const numLines = 20;
        const lineLength = 50;

        for (let i = 0; i < numLines; i++) {
            const startPos = new THREE.Vector3(
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 20,
                (Math.random() - 0.5) * 20
            );

            const points = [];
            let currentPos = startPos.clone();

            for (let j = 0; j < lineLength; j++) {
                points.push(currentPos.clone());

                const field = this.getVectorField(
                    currentPos.x,
                    currentPos.y,
                    currentPos.z,
                    0
                );

                if (field.length() > 0.001) {
                    field.normalize().multiplyScalar(0.5);
                    currentPos.add(field);
                } else {
                    break;
                }
            }

            if (points.length > 1) {
                const geometry = new THREE.BufferGeometry().setFromPoints(points);
                const material = new THREE.LineBasicMaterial({
                    color: 0x64ffda,
                    transparent: true,
                    opacity: 0.3
                });

                const line = new THREE.Line(geometry, material);
                this.fieldLines.push(line);
                this.fieldLinesGroup.add(line);
            }
        }

        this.fieldLinesGroup.visible = this.showFieldLines;
        this.scene.add(this.fieldLinesGroup);
    }

    addLights() {
        // Luz ambiente
        const ambientLight = new THREE.AmbientLight(0x404040, 0.4);
        this.scene.add(ambientLight);

        // Luz direccional principal
        const directionalLight = new THREE.DirectionalLight(0x64ffda, 0.6);
        directionalLight.position.set(50, 50, 50);
        this.scene.add(directionalLight);

        // Luces puntuales para crear ambiente dinámico
        const pointLight1 = new THREE.PointLight(0xff6b6b, 0.4, 60);
        pointLight1.position.set(20, 20, 20);
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0x6b6bff, 0.4, 60);
        pointLight2.position.set(-20, -20, -20);
        this.scene.add(pointLight2);
    }

    addAxes() {
        // Crear ejes de referencia sutiles
        const axesGroup = new THREE.Group();

        const axisLength = 25;

        // Eje X
        const xGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-axisLength, 0, 0),
            new THREE.Vector3(axisLength, 0, 0)
        ]);
        const xMaterial = new THREE.LineBasicMaterial({
            color: 0xff6b6b,
            transparent: true,
            opacity: 0.2
        });
        const xAxis = new THREE.Line(xGeometry, xMaterial);
        axesGroup.add(xAxis);

        // Eje Y
        const yGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, -axisLength, 0),
            new THREE.Vector3(0, axisLength, 0)
        ]);
        const yMaterial = new THREE.LineBasicMaterial({
            color: 0x6bff6b,
            transparent: true,
            opacity: 0.2
        });
        const yAxis = new THREE.Line(yGeometry, yMaterial);
        axesGroup.add(yAxis);

        // Eje Z
        const zGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, -axisLength),
            new THREE.Vector3(0, 0, axisLength)
        ]);
        const zMaterial = new THREE.LineBasicMaterial({
            color: 0x6b6bff,
            transparent: true,
            opacity: 0.2
        });
        const zAxis = new THREE.Line(zGeometry, zMaterial);
        axesGroup.add(zAxis);

        this.scene.add(axesGroup);
    }

    setupUI() {
        // Botones de tipo de campo
        const fieldButtons = document.querySelectorAll('.field-btn');
        fieldButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                fieldButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.fieldType = btn.dataset.field;
                document.getElementById('current-field').textContent = this.getFieldDisplayName();
                this.recreateFieldLines();
            });
        });

        // Controles de parámetros
        const setupSlider = (id, property, callback) => {
            const slider = document.getElementById(id);
            const valueSpan = document.getElementById(id + '-value');

            slider.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                this[property] = value;
                valueSpan.textContent = typeof value === 'number' ? value.toFixed(1) : value;
                if (callback) callback();
            });
        };

        setupSlider('intensity', 'intensity');
        setupSlider('frequency', 'frequency');
        setupSlider('scale', 'scale');
        setupSlider('speed', 'speed');
        setupSlider('particle-size', 'particleSize', () => {
            this.particleMaterial.size = this.particleSize * 1.5;
        });
        setupSlider('lifetime', 'particleLifetime');
        setupSlider('opacity', 'opacity', () => {
            this.particleMaterial.opacity = this.opacity;
        });

        // Control de número de partículas
        document.getElementById('particle-count').addEventListener('input', (e) => {
            const newCount = parseInt(e.target.value);
            document.getElementById('particles-value').textContent = newCount;
            if (newCount !== this.particleCount) {
                this.particleCount = newCount;
                this.recreateParticleSystem();
            }
        });

        // Botones de acción
        document.getElementById('reset-button').addEventListener('click', () => {
            this.resetSystem();
        });

        document.getElementById('toggle-field-lines').addEventListener('click', () => {
            this.toggleFieldLines();
        });
    }

    getFieldDisplayName() {
        const names = {
            'magnetic': 'Magnético',
            'gravitational': 'Gravitacional',
            'vortex': 'Vórtice',
            'wave': 'Ondulatorio'
        };
        return names[this.fieldType] || 'Desconocido';
    }

    recreateFieldLines() {
        // Eliminar líneas existentes
        if (this.fieldLinesGroup) {
            this.scene.remove(this.fieldLinesGroup);
        }

        // Crear nuevas líneas
        this.createFieldLines();
    }

    recreateParticleSystem() {
        // Eliminar sistema existente
        if (this.particleSystem) {
            this.scene.remove(this.particleSystem);
        }

        // Crear nuevo sistema
        this.setupParticleSystem();
    }

    toggleFieldLines() {
        this.showFieldLines = !this.showFieldLines;
        if (this.fieldLinesGroup) {
            this.fieldLinesGroup.visible = this.showFieldLines;
        }
    }

    resetSystem() {
        // Reiniciar todas las partículas
        for (let i = 0; i < this.particleCount; i++) {
            const particle = this.particles[i];
            particle.position.set(
                (Math.random() - 0.5) * 30,
                (Math.random() - 0.5) * 30,
                (Math.random() - 0.5) * 30
            );
            particle.velocity.set(0, 0, 0);
            particle.life = Math.random() * this.particleLifetime;
        }

        this.currentTime = 0;
        console.log('🔄 Sistema de campo vectorial reiniciado');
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

        // Contar partículas activas
        const activeParticles = this.particles.filter(p => p.life < p.maxLife).length;
        document.getElementById('active-particles').textContent = activeParticles;
        document.getElementById('time').textContent = this.currentTime.toFixed(2) + 's';
    }

    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());

        // Actualizar sistema de partículas
        this.updateParticles();

        // Actualizar controles
        if (this.controls) {
            this.controls.update();
        }

        // Actualizar tiempo
        this.currentTime += this.dt;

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
                    console.log(`⏸️ Sistema ${this.isPaused ? 'pausado' : 'activo'}`);
                    break;
                case 'KeyR':
                    this.resetSystem();
                    break;
                case 'KeyF':
                    this.toggleFieldLines();
                    break;
            }
        });
    }

    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
    }

    dispose() {
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        if (this.renderer) {
            this.renderer.dispose();
        }

        console.log('🧹 Sistema de campo vectorial limpiado');
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    const app = new VectorFieldSystem();

    // Limpiar cuando se cierre la página
    window.addEventListener('beforeunload', () => {
        app.dispose();
    });
});

export default VectorFieldSystem;