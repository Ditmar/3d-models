import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

class NBodySimulation {
    constructor() {
        // Parámetros de simulación
        this.bodyCount = 1;
        this.gravitationalConstant = 1.0;
        this.timeScale = 5.0; // Valor por defecto más rápido
        this.centralMass = 50;

        // Parámetros visuales
        this.trailLength = 200;
        this.bodySize = 0.5;
        this.trailOpacity = 0.7;

        // Variables de control
        this.isPaused = false;
        this.currentPreset = 'single';
        this.simulationTime = 0;
        this.dt = 0.008; // Paso de tiempo optimizado para velocidad y estabilidad

        // Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        this.animationId = null;

        // Sistema de cuerpos
        this.bodies = [];
        this.bodyMeshes = [];
        this.trails = [];
        this.trailMaterials = [];

        // Performance monitoring
        this.lastTime = 0;
        this.frameCount = 0;
        this.fps = 60;

        // Presets de configuraciones
        this.presets = {
            single: {
                name: 'Cuerpo Individual',
                description: 'Un solo cuerpo en movimiento rectilíneo uniforme',
                bodies: 1
            },
            binary: {
                name: 'Sistema Binario',
                description: 'Dos cuerpos orbitando su centro de masa',
                bodies: 2
            },
            'three-body': {
                name: 'Problema de 3 Cuerpos',
                description: 'Tres cuerpos con interacción caótica',
                bodies: 3
            },
            solar: {
                name: 'Sistema Solar Simplificado',
                description: 'Sol con varios planetas',
                bodies: 5
            },
            figure8: {
                name: 'Órbita Figura-8',
                description: 'Tres cuerpos en órbita especial estable',
                bodies: 3
            },
            chaotic: {
                name: 'Sistema Caótico',
                description: 'Múltiples cuerpos con comportamiento impredecible',
                bodies: 7
            }
        };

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
        this.scene.background = new THREE.Color(0x020308);

        // Crear cámara
        this.camera = new THREE.PerspectiveCamera(
            60,
            window.innerWidth / window.innerHeight,
            0.1,
            3000 // Aumentar distancia máxima para ver todo el sistema
        );
        this.camera.position.set(120, 80, 120); // Posición más alejada para ver mejor

        // Crear renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: true
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setClearColor(0x020308, 1);

        // Añadir canvas al DOM
        const container = document.getElementById('canvas-container');
        container.appendChild(this.renderer.domElement);

        // Crear controles de órbita
        this.controls = new OrbitControls(this.camera, this.renderer.domElement);
        this.controls.enableDamping = true;
        this.controls.dampingFactor = 0.05;
        this.controls.maxDistance = 400; // Permitir alejarse más para ver todo el sistema
        this.controls.minDistance = 10;

        // Configurar sistema inicial
        this.setupBodies();

        // Añadir luces y elementos visuales
        this.addLights();
        this.addBackground();

        console.log('🌌 Simulador N-Cuerpos inicializado');
    }

    // Clase para representar un cuerpo celeste
    createBody(mass, position, velocity, color = 0xffffff, name = 'Body') {
        return {
            mass: mass,
            position: position.clone(),
            velocity: velocity.clone(),
            acceleration: new THREE.Vector3(0, 0, 0),
            color: color,
            name: name,
            trail: []
        };
    }

    setupBodies() {
        // Limpiar cuerpos existentes
        this.clearBodies();

        switch (this.currentPreset) {
            case 'single':
                this.setupSingleBody();
                break;
            case 'binary':
                this.setupBinarySystem();
                break;
            case 'three-body':
                this.setupThreeBodySystem();
                break;
            case 'solar':
                this.setupSolarSystem();
                break;
            case 'figure8':
                this.setupFigure8();
                break;
            case 'chaotic':
                this.setupChaoticSystem();
                break;
        }

        this.createBodyMeshes();
        this.simulationTime = 0;
    }

    setupSingleBody() {
        this.bodies = [
            this.createBody(
                10,
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(1, 0, 0.5),
                0x64ffda,
                'Cuerpo Libre'
            )
        ];
    }

    setupBinarySystem() {
        // Sistema binario con masas iguales
        const separation = 20;
        const orbitalSpeed = 0.7;

        this.bodies = [
            this.createBody(
                15,
                new THREE.Vector3(-separation / 2, 0, 0),
                new THREE.Vector3(0, 0, orbitalSpeed),
                0xff6b6b,
                'Estrella A'
            ),
            this.createBody(
                15,
                new THREE.Vector3(separation / 2, 0, 0),
                new THREE.Vector3(0, 0, -orbitalSpeed),
                0x6b6bff,
                'Estrella B'
            )
        ];
    }

    setupThreeBodySystem() {
        // Configuración clásica de 3 cuerpos
        this.bodies = [
            this.createBody(
                20,
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(0, 0, 0),
                0xffeb3b,
                'Cuerpo Central'
            ),
            this.createBody(
                8,
                new THREE.Vector3(25, 0, 0),
                new THREE.Vector3(0, 0, 0.8),
                0xff6b6b,
                'Cuerpo 1'
            ),
            this.createBody(
                6,
                new THREE.Vector3(-15, 20, 0),
                new THREE.Vector3(-0.6, 0.3, 0),
                0x6bff6b,
                'Cuerpo 2'
            )
        ];
    }

    setupSolarSystem() {
        // Sistema solar simplificado con distancias más realistas
        this.bodies = [
            // Sol (centro del sistema)
            this.createBody(
                150, // Masa mayor para mantener órbitas estables
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(0, 0, 0),
                0xffeb3b,
                'Sol'
            ),
            // Planetas con distancias más espaciadas
            this.createBody(
                2,
                new THREE.Vector3(30, 0, 0), // Mercurio más lejos
                new THREE.Vector3(0, 0, 1.0),
                0xff6b6b,
                'Mercurio'
            ),
            this.createBody(
                3,
                new THREE.Vector3(50, 0, 0), // Venus bien separado
                new THREE.Vector3(0, 0, 0.8),
                0xffa726,
                'Venus'
            ),
            this.createBody(
                4,
                new THREE.Vector3(75, 0, 0), // Tierra con buena separación
                new THREE.Vector3(0, 0, 0.65),
                0x64ffda,
                'Tierra'
            ),
            this.createBody(
                2.5,
                new THREE.Vector3(110, 0, 0), // Marte mucho más lejos
                new THREE.Vector3(0, 0, 0.5),
                0xff5722,
                'Marte'
            ),
            // Agregar Júpiter para más realismo
            this.createBody(
                8,
                new THREE.Vector3(160, 0, 0), // Júpiter en el exterior
                new THREE.Vector3(0, 0, 0.35),
                0xffa500,
                'Júpiter'
            )
        ];
    }

    setupFigure8() {
        // Órbita figura-8 estable (Chenciner-Montgomery)
        const initialSpeed = 0.93240737;
        this.bodies = [
            this.createBody(
                10,
                new THREE.Vector3(-9.7000436, 0, 0),
                new THREE.Vector3(0.466203685, 0.43236573, 0),
                0xff6b6b,
                'Alpha'
            ),
            this.createBody(
                10,
                new THREE.Vector3(9.7000436, 0, 0),
                new THREE.Vector3(0.466203685, 0.43236573, 0),
                0x6bff6b,
                'Beta'
            ),
            this.createBody(
                10,
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(-0.93240737, -0.86473146, 0),
                0x6b6bff,
                'Gamma'
            )
        ];
    }

    setupChaoticSystem() {
        // Sistema con múltiples cuerpos para caos
        this.bodies = [];
        const numBodies = 7;

        for (let i = 0; i < numBodies; i++) {
            const angle = (i / numBodies) * Math.PI * 2;
            const radius = 15 + Math.random() * 25;
            const mass = 3 + Math.random() * 8;

            // Colores variados
            const colors = [0xff6b6b, 0x6bff6b, 0x6b6bff, 0xffeb3b,
                0xff9800, 0x9c27b0, 0x00bcd4];

            this.bodies.push(this.createBody(
                mass,
                new THREE.Vector3(
                    Math.cos(angle) * radius,
                    (Math.random() - 0.5) * 10,
                    Math.sin(angle) * radius
                ),
                new THREE.Vector3(
                    -Math.sin(angle) * (0.3 + Math.random() * 0.4),
                    (Math.random() - 0.5) * 0.2,
                    Math.cos(angle) * (0.3 + Math.random() * 0.4)
                ),
                colors[i],
                `Cuerpo ${i + 1}`
            ));
        }
    }

    createBodyMeshes() {
        // Limpiar meshes existentes
        this.bodyMeshes.forEach(mesh => this.scene.remove(mesh));
        this.trails.forEach(trail => this.scene.remove(trail));
        this.bodyMeshes = [];
        this.trails = [];
        this.trailMaterials = [];

        // Crear meshes para cada cuerpo
        this.bodies.forEach((body, index) => {
            // Calcular tamaño basado en masa
            const radius = Math.max(0.5, Math.log(body.mass + 1) * this.bodySize);

            // Geometría esférica
            const geometry = new THREE.SphereGeometry(radius, 16, 16);

            // Material con brillo
            const material = new THREE.MeshPhongMaterial({
                color: body.color,
                emissive: new THREE.Color(body.color).multiplyScalar(0.2),
                shininess: 100
            });

            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.copy(body.position);

            this.scene.add(mesh);
            this.bodyMeshes.push(mesh);

            // Crear material para la cola
            const trailMaterial = new THREE.LineBasicMaterial({
                color: body.color,
                transparent: true,
                opacity: this.trailOpacity,
                linewidth: 2
            });
            this.trailMaterials.push(trailMaterial);

            // Crear geometría vacía para la cola
            const trailGeometry = new THREE.BufferGeometry();
            const trail = new THREE.Line(trailGeometry, trailMaterial);
            this.scene.add(trail);
            this.trails.push(trail);
        });
    }

    // Física gravitacional usando Runge-Kutta de 4to orden
    calculateGravitationalForce(body1, body2) {
        const r = body2.position.clone().sub(body1.position);
        const distance = r.length();

        if (distance < 0.1) return new THREE.Vector3(0, 0, 0); // Evitar singularidades

        const forceMagnitude = this.gravitationalConstant * body1.mass * body2.mass / (distance * distance);
        return r.normalize().multiplyScalar(forceMagnitude / body1.mass);
    }

    updatePhysics() {
        if (this.isPaused || this.bodies.length === 0) return;

        const dt = this.dt * this.timeScale;

        // Integración Runge-Kutta de 4to orden para cada cuerpo
        this.bodies.forEach((body, i) => {
            // k1
            const k1v = this.calculateTotalAcceleration(body, i).multiplyScalar(dt);
            const k1r = body.velocity.clone().multiplyScalar(dt);

            // k2
            const tempPos1 = body.position.clone().add(k1r.clone().multiplyScalar(0.5));
            const tempVel1 = body.velocity.clone().add(k1v.clone().multiplyScalar(0.5));
            const tempBody1 = { ...body, position: tempPos1, velocity: tempVel1 };
            const k2v = this.calculateTotalAcceleration(tempBody1, i).multiplyScalar(dt);
            const k2r = tempVel1.multiplyScalar(dt);

            // k3
            const tempPos2 = body.position.clone().add(k2r.clone().multiplyScalar(0.5));
            const tempVel2 = body.velocity.clone().add(k2v.clone().multiplyScalar(0.5));
            const tempBody2 = { ...body, position: tempPos2, velocity: tempVel2 };
            const k3v = this.calculateTotalAcceleration(tempBody2, i).multiplyScalar(dt);
            const k3r = tempVel2.multiplyScalar(dt);

            // k4
            const tempPos3 = body.position.clone().add(k3r);
            const tempVel3 = body.velocity.clone().add(k3v);
            const tempBody3 = { ...body, position: tempPos3, velocity: tempVel3 };
            const k4v = this.calculateTotalAcceleration(tempBody3, i).multiplyScalar(dt);
            const k4r = tempVel3.multiplyScalar(dt);

            // Actualización final
            const deltaV = k1v.add(k2v.multiplyScalar(2)).add(k3v.multiplyScalar(2)).add(k4v).multiplyScalar(1 / 6);
            const deltaR = k1r.add(k2r.multiplyScalar(2)).add(k3r.multiplyScalar(2)).add(k4r).multiplyScalar(1 / 6);

            body.velocity.add(deltaV);
            body.position.add(deltaR);

            // Actualizar cola
            body.trail.push(body.position.clone());
            if (body.trail.length > this.trailLength) {
                body.trail.shift();
            }
        });

        this.simulationTime += dt;
    }

    calculateTotalAcceleration(body, bodyIndex) {
        const totalAcceleration = new THREE.Vector3(0, 0, 0);

        this.bodies.forEach((otherBody, otherIndex) => {
            if (bodyIndex !== otherIndex) {
                const force = this.calculateGravitationalForce(body, otherBody);
                totalAcceleration.add(force);
            }
        });

        return totalAcceleration;
    }

    updateVisuals() {
        // Actualizar posiciones de los cuerpos
        this.bodies.forEach((body, index) => {
            if (this.bodyMeshes[index]) {
                this.bodyMeshes[index].position.copy(body.position);
            }

            // Actualizar colas
            if (this.trails[index] && body.trail.length > 1) {
                const positions = new Float32Array(body.trail.length * 3);
                body.trail.forEach((pos, i) => {
                    positions[i * 3] = pos.x;
                    positions[i * 3 + 1] = pos.y;
                    positions[i * 3 + 2] = pos.z;
                });

                this.trails[index].geometry.setAttribute('position',
                    new THREE.BufferAttribute(positions, 3));
                this.trails[index].geometry.attributes.position.needsUpdate = true;
            }
        });
    }

    addLights() {
        // Luz ambiente suave
        const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(ambientLight);

        // Luz direccional principal
        const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
        directionalLight.position.set(100, 100, 50);
        directionalLight.castShadow = true;
        this.scene.add(directionalLight);

        // Luces puntuales para ambientación
        const pointLight1 = new THREE.PointLight(0x64ffda, 0.5, 200);
        pointLight1.position.set(50, 50, 50);
        this.scene.add(pointLight1);

        const pointLight2 = new THREE.PointLight(0xff6b6b, 0.3, 150);
        pointLight2.position.set(-50, -30, -50);
        this.scene.add(pointLight2);
    }

    addBackground() {
        // Crear campo de estrellas
        const starsGeometry = new THREE.BufferGeometry();
        const starsCount = 2000;
        const positions = new Float32Array(starsCount * 3);

        for (let i = 0; i < starsCount; i++) {
            positions[i * 3] = (Math.random() - 0.5) * 2000; // Campo de estrellas más grande
            positions[i * 3 + 1] = (Math.random() - 0.5) * 2000;
            positions[i * 3 + 2] = (Math.random() - 0.5) * 2000;
        }

        starsGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const starsMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.5,
            transparent: true,
            opacity: 0.8
        });

        const stars = new THREE.Points(starsGeometry, starsMaterial);
        this.scene.add(stars);

        // Añadir ejes de referencia sutiles
        this.addAxes();
    }

    addAxes() {
        const axesGroup = new THREE.Group();
        const axisLength = 100;

        // Eje X (rojo)
        const xGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-axisLength, 0, 0),
            new THREE.Vector3(axisLength, 0, 0)
        ]);
        const xMaterial = new THREE.LineBasicMaterial({
            color: 0xff6b6b,
            transparent: true,
            opacity: 0.1
        });
        const xAxis = new THREE.Line(xGeometry, xMaterial);
        axesGroup.add(xAxis);

        // Eje Y (verde)
        const yGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, -axisLength, 0),
            new THREE.Vector3(0, axisLength, 0)
        ]);
        const yMaterial = new THREE.LineBasicMaterial({
            color: 0x6bff6b,
            transparent: true,
            opacity: 0.1
        });
        const yAxis = new THREE.Line(yGeometry, yMaterial);
        axesGroup.add(yAxis);

        // Eje Z (azul)
        const zGeometry = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(0, 0, -axisLength),
            new THREE.Vector3(0, 0, axisLength)
        ]);
        const zMaterial = new THREE.LineBasicMaterial({
            color: 0x6b6bff,
            transparent: true,
            opacity: 0.1
        });
        const zAxis = new THREE.Line(zGeometry, zMaterial);
        axesGroup.add(zAxis);

        this.scene.add(axesGroup);
    }

    clearBodies() {
        // Remover meshes existentes
        this.bodyMeshes.forEach(mesh => {
            this.scene.remove(mesh);
            mesh.geometry.dispose();
            mesh.material.dispose();
        });

        this.trails.forEach(trail => {
            this.scene.remove(trail);
            trail.geometry.dispose();
            trail.material.dispose();
        });

        this.bodyMeshes = [];
        this.trails = [];
        this.trailMaterials = [];
        this.bodies = [];
    }

    setupUI() {
        // Botones de presets
        const presetButtons = document.querySelectorAll('.preset-btn');
        presetButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                presetButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentPreset = btn.dataset.preset;
                this.updateScenarioInfo();
                this.setupBodies();
            });
        });

        // Controles deslizantes
        this.setupSlider('body-count', 'bodyCount', 'bodies-value', '', (value) => {
            if (this.currentPreset === 'chaotic') {
                // Para modo caótico, permitir cambio dinámico
                this.bodyCount = value;
                this.setupBodies();
            }
        });

        this.setupSlider('gravitational-constant', 'gravitationalConstant', 'g-value');
        this.setupSlider('time-scale', 'timeScale', 'time-value', 'x');
        this.setupSlider('central-mass', 'centralMass', 'mass-value');
        this.setupSlider('trail-length', 'trailLength', 'trail-value', '', (value) => {
            this.trailLength = value;
            // Recortar colas existentes si es necesario
            this.bodies.forEach(body => {
                if (body.trail.length > this.trailLength) {
                    body.trail = body.trail.slice(-this.trailLength);
                }
            });
        });
        this.setupSlider('body-size', 'bodySize', 'size-value', '', () => {
            this.createBodyMeshes();
        });
        this.setupSlider('trail-opacity', 'trailOpacity', 'opacity-value', '', (value) => {
            this.trailMaterials.forEach(material => {
                material.opacity = value;
            });
        });

        // Botones de acción
        document.getElementById('reset-btn').addEventListener('click', () => {
            this.resetSimulation();
        });

        document.getElementById('pause-btn').addEventListener('click', () => {
            this.togglePause();
        });

        // Botones de velocidad predefinida
        const speedButtons = document.querySelectorAll('[data-speed]');
        speedButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const speed = parseFloat(btn.dataset.speed);
                this.timeScale = speed;

                // Actualizar el slider y su valor mostrado
                const timeSlider = document.getElementById('time-scale');
                const timeValue = document.getElementById('time-value');
                timeSlider.value = speed;
                timeValue.textContent = speed.toFixed(1) + 'x';

                // Feedback visual temporal
                speedButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                setTimeout(() => btn.classList.remove('active'), 300);

                console.log(`🚀 Velocidad ajustada a ${speed}x`);
            });
        });

        // Actualizar info inicial
        this.updateScenarioInfo();
    }

    setupSlider(id, property, valueId, suffix = '', callback = null) {
        const slider = document.getElementById(id);
        const valueSpan = document.getElementById(valueId);

        slider.addEventListener('input', (e) => {
            const value = parseFloat(e.target.value);
            this[property] = value;
            valueSpan.textContent = value.toFixed(1) + suffix;
            if (callback) callback(value);
        });
    }

    updateScenarioInfo() {
        const scenarioElement = document.getElementById('current-scenario');
        if (this.presets[this.currentPreset]) {
            scenarioElement.textContent = this.presets[this.currentPreset].name;
        }
    }

    resetSimulation() {
        this.simulationTime = 0;
        this.setupBodies();
        console.log('🔄 Simulación reiniciada');
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        const pauseBtn = document.getElementById('pause-btn');
        pauseBtn.textContent = this.isPaused ? '▶️ Reanudar' : '⏸️ Pausar';
        console.log(`⏸️ Simulación ${this.isPaused ? 'pausada' : 'reanudada'}`);
    }

    setTimeScale(speed) {
        this.timeScale = speed;

        // Actualizar el slider y su valor mostrado
        const timeSlider = document.getElementById('time-scale');
        const timeValue = document.getElementById('time-value');
        timeSlider.value = speed;
        timeValue.textContent = speed.toFixed(1) + 'x';

        console.log(`🚀 Velocidad ajustada a ${speed}x`);
    }

    increaseSpeed() {
        const newSpeed = Math.min(20.0, this.timeScale + 1.0);
        this.setTimeScale(newSpeed);
    }

    decreaseSpeed() {
        const newSpeed = Math.max(0.1, this.timeScale - 1.0);
        this.setTimeScale(newSpeed);
    }

    // Cálculos de energía y estadísticas
    calculateTotalEnergy() {
        let kineticEnergy = 0;
        let potentialEnergy = 0;

        // Energía cinética
        this.bodies.forEach(body => {
            kineticEnergy += 0.5 * body.mass * body.velocity.lengthSq();
        });

        // Energía potencial
        for (let i = 0; i < this.bodies.length; i++) {
            for (let j = i + 1; j < this.bodies.length; j++) {
                const r = this.bodies[i].position.distanceTo(this.bodies[j].position);
                if (r > 0.1) {
                    potentialEnergy -= this.gravitationalConstant *
                        this.bodies[i].mass * this.bodies[j].mass / r;
                }
            }
        }

        return kineticEnergy + potentialEnergy;
    }

    calculateCenterOfMass() {
        let totalMass = 0;
        const centerOfMass = new THREE.Vector3(0, 0, 0);

        this.bodies.forEach(body => {
            centerOfMass.add(body.position.clone().multiplyScalar(body.mass));
            totalMass += body.mass;
        });

        if (totalMass > 0) {
            centerOfMass.divideScalar(totalMass);
        }

        return centerOfMass;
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

        document.getElementById('active-bodies').textContent = this.bodies.length;
        document.getElementById('sim-time').textContent = this.simulationTime.toFixed(1) + 's';

        if (this.bodies.length > 0) {
            const totalEnergy = this.calculateTotalEnergy();
            document.getElementById('total-energy').textContent = totalEnergy.toFixed(2);

            const centerOfMass = this.calculateCenterOfMass();
            document.getElementById('center-mass').textContent =
                `(${centerOfMass.x.toFixed(1)},${centerOfMass.y.toFixed(1)},${centerOfMass.z.toFixed(1)})`;
        }
    }

    animate() {
        this.animationId = requestAnimationFrame(() => this.animate());

        // Actualizar física
        this.updatePhysics();

        // Actualizar visuales
        this.updateVisuals();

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
                case 'Space':
                    event.preventDefault();
                    this.togglePause();
                    break;
                case 'KeyR':
                    this.resetSimulation();
                    break;
                case 'KeyC':
                    // Centrar cámara en el centro de masa
                    const centerOfMass = this.calculateCenterOfMass();
                    this.controls.target.copy(centerOfMass);
                    break;
                case 'Digit1':
                    this.setTimeScale(0.5);
                    break;
                case 'Digit2':
                    this.setTimeScale(2.0);
                    break;
                case 'Digit3':
                    this.setTimeScale(8.0);
                    break;
                case 'Digit4':
                    this.setTimeScale(15.0);
                    break;
                case 'ArrowUp':
                    event.preventDefault();
                    this.increaseSpeed();
                    break;
                case 'ArrowDown':
                    event.preventDefault();
                    this.decreaseSpeed();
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

        this.clearBodies();

        if (this.renderer) {
            this.renderer.dispose();
        }

        console.log('🧹 Simulador N-Cuerpos limpiado');
    }
}

// Inicializar la aplicación cuando el DOM esté listo
document.addEventListener('DOMContentLoaded', () => {
    const app = new NBodySimulation();

    // Limpiar cuando se cierre la página
    window.addEventListener('beforeunload', () => {
        app.dispose();
    });
});

export default NBodySimulation;