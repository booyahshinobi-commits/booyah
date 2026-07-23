/**
 * ABANDONED - Horror Experience
 * World Generator
 * 
 * Creates the abandoned hospital environment with multiple interconnected areas.
 */

class World {
    constructor(scene, settings) {
        this.scene = scene;
        this.settings = settings;
        
        // World state
        this.rooms = [];
        this.corridors = [];
        this.interactables = [];
        this.lights = [];
        this.particles = [];
        
        // Generate the world
        this.generateWorld();
    }
    
    generateWorld() {
        // Create floor
        this.createFloor();
        
        // Create walls and rooms
        this.createRooms();
        
        // Create ceiling
        this.createCeiling();
        
        // Add props and decorations
        this.addProps();
        
        // Add lighting
        this.addLighting();
        
        // Add particles
        this.addParticles();
    }
    
    createFloor() {
        // Main floor - large plane
        const floorGeometry = new THREE.PlaneGeometry(200, 200);
        const floorMaterial = new THREE.MeshStandardMaterial({
            color: 0x3a3a3a,
            roughness: 0.9,
            metalness: 0.1
        });
        
        const floor = new THREE.Mesh(floorGeometry, floorMaterial);
        floor.rotation.x = -Math.PI / 2;
        floor.receiveShadow = true;
        floor.name = 'Floor';
        this.scene.add(floor);
    }
    
    createRooms() {
        // Create entrance hall
        this.createRoom('entrance', 0, 0, 20, 15);
        
        // Create main corridor
        this.createCorridor(0, 0, 10, 60);
        
        // Create patient rooms along corridor
        this.createRoom('patient_room_1', -15, 0, 10, 12);
        this.createRoom('patient_room_2', 15, 0, 10, 12);
        this.createRoom('patient_room_3', -15, 0, 30, 12);
        this.createRoom('patient_room_4', 15, 0, 30, 12);
        
        // Create nurses station
        this.createRoom('nurses_station', 0, 0, 50, 15);
        
        // Create operating room
        this.createRoom('operating_room', -20, 0, 50, 18);
        
        // Create morgue (basement access)
        this.createRoom('morgue', 20, 0, 50, 15);
        
        // Create laboratory
        this.createRoom('laboratory', -25, 0, 75, 20);
        
        // Create offices
        this.createRoom('office_1', 15, 0, 75, 12);
        this.createRoom('office_2', 15, 0, 95, 12);
        
        // Create chapel
        this.createRoom('chapel', 0, 0, 100, 25);
        
        // Create basement stairs
        this.createStairs('basement_stairs', 0, 0, 115, -5);
        
        // Create basement area
        this.createRoom('basement', 0, -5, 130, 30);
        
        // Create generator room
        this.createRoom('generator_room', -15, -5, 130, 15);
        
        // Create storage rooms
        this.createRoom('storage_1', 15, -5, 130, 12);
        this.createRoom('storage_2', 15, -5, 150, 12);
        
        // Create tunnel entrance
        this.createTunnel('tunnel_entrance', 0, -5, 160);
    }
    
    createRoom(name, x, y, z, size) {
        const wallHeight = 4;
        const wallThickness = 0.3;
        
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a4a4a,
            roughness: 0.95,
            metalness: 0.05
        });
        
        // Create walls
        const walls = [];
        
        // North wall
        const northWall = this.createWall(x - size/2, y, z - size/2, size, wallHeight, wallThickness, wallMaterial);
        walls.push(northWall);
        
        // South wall
        const southWall = this.createWall(x - size/2, y, z + size/2, size, wallHeight, wallThickness, wallMaterial);
        walls.push(southWall);
        
        // West wall
        const westWall = this.createWall(x - size/2, y, z - size/2, wallThickness, wallHeight, size, wallMaterial);
        walls.push(westWall);
        
        // East wall
        const eastWall = this.createWall(x + size/2, y, z - size/2, wallThickness, wallHeight, size, wallMaterial);
        walls.push(eastWall);
        
        // Add door opening to one wall (simplified)
        if (name.includes('room') || name.includes('office')) {
            this.createDoorway(walls[walls.length - 1], x, y, z, size);
        }
        
        // Store room data
        this.rooms.push({
            name: name,
            position: new THREE.Vector3(x, y, z),
            size: size,
            walls: walls
        });
    }
    
    createWall(x, y, z, width, height, thickness, material) {
        const geometry = new THREE.BoxGeometry(width, height, thickness);
        const wall = new THREE.Mesh(geometry, material);
        wall.position.set(x, y + height/2, z);
        wall.castShadow = true;
        wall.receiveShadow = true;
        this.scene.add(wall);
        return wall;
    }
    
    createCorridor(x, y, z, length) {
        const width = 4;
        const height = 4;
        const wallThickness = 0.3;
        
        const wallMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a4a4a,
            roughness: 0.95,
            metalness: 0.05
        });
        
        // Left wall
        const leftWall = this.createWall(x - width/2 - wallThickness/2, y, z, wallThickness, height, length, wallMaterial);
        
        // Right wall
        const rightWall = this.createWall(x + width/2 + wallThickness/2, y, z, wallThickness, height, length, wallMaterial);
        
        this.corridors.push({
            position: new THREE.Vector3(x, y, z),
            length: length,
            width: width,
            walls: [leftWall, rightWall]
        });
    }
    
    createStairs(name, x, y, z, direction) {
        const stairCount = 12;
        const stairWidth = 3;
        const stairDepth = 0.3;
        const stairHeight = 0.2;
        
        const stairMaterial = new THREE.MeshStandardMaterial({
            color: 0x5a5a5a,
            roughness: 0.9,
            metalness: 0.1
        });
        
        for (let i = 0; i < stairCount; i++) {
            const stair = new THREE.Mesh(
                new THREE.BoxGeometry(stairWidth, stairHeight, stairDepth),
                stairMaterial
            );
            
            if (direction < 0) {
                stair.position.set(x, y + i * stairHeight, z - i * stairDepth);
            } else {
                stair.position.set(x, y + i * stairHeight, z + i * stairDepth);
            }
            
            stair.castShadow = true;
            stair.receiveShadow = true;
            this.scene.add(stair);
        }
    }
    
    createTunnel(name, x, y, z) {
        const tunnelLength = 50;
        const tunnelRadius = 3;
        const segments = 20;
        
        const tunnelMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a2a2a,
            roughness: 0.95,
            metalness: 0.05,
            side: THREE.DoubleSide
        });
        
        const tunnelGeometry = new THREE.CylinderGeometry(tunnelRadius, tunnelRadius, tunnelLength, 16, 1, true);
        const tunnel = new THREE.Mesh(tunnelGeometry, tunnelMaterial);
        tunnel.rotation.x = Math.PI / 2;
        tunnel.position.set(x, y + tunnelRadius, z + tunnelLength/2);
        tunnel.receiveShadow = true;
        this.scene.add(tunnel);
    }
    
    createDoorway(wall, roomX, roomY, roomZ, roomSize) {
        // Simplified doorway - in production would cut actual hole in wall
        const doorFrameMaterial = new THREE.MeshStandardMaterial({
            color: 0x3a3a3a,
            roughness: 0.8,
            metalness: 0.3
        });
        
        const doorFrame = new THREE.Mesh(
            new THREE.BoxGeometry(2.5, 3, 0.2),
            doorFrameMaterial
        );
        doorFrame.position.set(roomX, roomY + 1.5, roomZ + roomSize/2 + 0.2);
        this.scene.add(doorFrame);
    }
    
    createCeiling() {
        const ceilingGeometry = new THREE.PlaneGeometry(200, 200);
        const ceilingMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a2a2a,
            roughness: 0.9,
            metalness: 0.1
        });
        
        const ceiling = new THREE.Mesh(ceilingGeometry, ceilingMaterial);
        ceiling.rotation.x = Math.PI / 2;
        ceiling.position.y = 4;
        ceiling.receiveShadow = true;
        ceiling.name = 'Ceiling';
        this.scene.add(ceiling);
    }
    
    addProps() {
        // Add medical equipment
        this.addMedicalCart(-5, 0, 8);
        this.addMedicalCart(5, 0, 8);
        
        // Add beds in patient rooms
        this.addHospitalBed(-12, 0, 10);
        this.addHospitalBed(12, 0, 10);
        this.addHospitalBed(-12, 0, 30);
        this.addHospitalBed(12, 0, 30);
        
        // Add lockers
        this.addLocker(-8, 0, 5);
        this.addLocker(8, 0, 5);
        
        // Add desks in offices
        this.addOfficeDesk(12, 0, 75);
        this.addOfficeDesk(12, 0, 95);
        
        // Add surgical light in operating room
        this.addSurgicalLight(-20, 3.5, 50);
        
        // Add body trays in morgue
        this.addMorgueTray(18, 0.8, 48);
        this.addMorgueTray(18, 1.8, 48);
        
        // Add lab equipment
        this.addLabEquipment(-22, 0, 75);
        
        // Add chairs
        this.addChair(-3, 0, 50);
        this.addChair(3, 0, 50);
        
        // Add scattered papers
        this.addScatteredPapers(0, 0.02, 40);
        this.addScatteredPapers(-5, 0.02, 60);
        
        // Add blood stains (decals)
        this.addBloodStain(-10, 0.02, 12);
        this.addBloodStain(0, 0.02, 70);
        
        // Add broken glass
        this.addBrokenGlass(5, 0.02, 35);
        
        // Add barrels in basement
        this.addBarrel(10, -5, 135);
        this.addBarrel(12, -5, 140);
        
        // Add crates
        this.addCrate(-10, -5, 145);
        this.addCrate(-8, -5, 148);
    }
    
    addMedicalCart(x, y, z) {
        const cartGroup = new THREE.Group();
        
        const cartMaterial = new THREE.MeshStandardMaterial({
            color: 0xcccccc,
            roughness: 0.5,
            metalness: 0.7
        });
        
        // Cart base
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.1, 0.5), cartMaterial);
        base.position.y = 0.05;
        base.castShadow = true;
        cartGroup.add(base);
        
        // Cart shelves
        for (let i = 1; i <= 3; i++) {
            const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.05, 0.5), cartMaterial);
            shelf.position.y = i * 0.3;
            shelf.castShadow = true;
            cartGroup.add(shelf);
        }
        
        // Wheels
        const wheelMaterial = new THREE.MeshStandardMaterial({ color: 0x1a1a1a });
        const wheelPositions = [
            [-0.35, 0.05, -0.2], [0.35, 0.05, -0.2],
            [-0.35, 0.05, 0.2], [0.35, 0.05, 0.2]
        ];
        
        wheelPositions.forEach(pos => {
            const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 8), wheelMaterial);
            wheel.rotation.x = Math.PI / 2;
            wheel.position.set(...pos);
            cartGroup.add(wheel);
        });
        
        cartGroup.position.set(x, y, z);
        this.scene.add(cartGroup);
    }
    
    addHospitalBed(x, y, z) {
        const bedGroup = new THREE.Group();
        
        const frameMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a4a5a,
            roughness: 0.6,
            metalness: 0.5
        });
        
        const mattressMaterial = new THREE.MeshStandardMaterial({
            color: 0xf5f5f5,
            roughness: 0.9,
            metalness: 0.0
        });
        
        // Bed frame
        const frame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 1), frameMaterial);
        frame.position.y = 0.5;
        frame.castShadow = true;
        bedGroup.add(frame);
        
        // Mattress
        const mattress = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 0.9), mattressMaterial);
        mattress.position.y = 0.7;
        mattress.castShadow = true;
        bedGroup.add(mattress);
        
        // Pillow
        const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.15, 0.6), mattressMaterial);
        pillow.position.set(0.8, 0.8, 0);
        bedGroup.add(pillow);
        
        // Legs
        const legMaterial = frameMaterial;
        const legPositions = [
            [-0.9, 0.25, -0.4], [0.9, 0.25, -0.4],
            [-0.9, 0.25, 0.4], [0.9, 0.25, 0.4]
        ];
        
        legPositions.forEach(pos => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), legMaterial);
            leg.position.set(...pos);
            bedGroup.add(leg);
        });
        
        bedGroup.position.set(x, y, z);
        this.scene.add(bedGroup);
    }
    
    addLocker(x, y, z) {
        const lockerMaterial = new THREE.MeshStandardMaterial({
            color: 0x5a6a7a,
            roughness: 0.7,
            metalness: 0.4
        });
        
        const locker = new THREE.Mesh(new THREE.BoxGeometry(0.6, 2, 0.5), lockerMaterial);
        locker.position.set(x, y + 1, z);
        locker.castShadow = true;
        locker.receiveShadow = true;
        this.scene.add(locker);
    }
    
    addOfficeDesk(x, y, z) {
        const deskGroup = new THREE.Group();
        
        const woodMaterial = new THREE.MeshStandardMaterial({
            color: 0x6a4a3a,
            roughness: 0.8,
            metalness: 0.1
        });
        
        // Desk top
        const top = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.8), woodMaterial);
        top.position.y = 0.75;
        top.castShadow = true;
        deskGroup.add(top);
        
        // Legs
        const legMaterial = new THREE.MeshStandardMaterial({ color: 0x2a2a2a, metalness: 0.6 });
        const legPositions = [
            [-0.65, 0.375, -0.35], [0.65, 0.375, -0.35],
            [-0.65, 0.375, 0.35], [0.65, 0.375, 0.35]
        ];
        
        legPositions.forEach(pos => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 8), legMaterial);
            leg.position.set(...pos);
            deskGroup.add(leg);
        });
        
        deskGroup.position.set(x, y, z);
        this.scene.add(deskGroup);
    }
    
    addChair(x, y, z) {
        const chairGroup = new THREE.Group();
        const material = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 0.7 });
        
        // Seat
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.5), material);
        seat.position.y = 0.45;
        seat.castShadow = true;
        chairGroup.add(seat);
        
        // Back
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.05), material);
        back.position.set(0, 0.75, -0.225);
        back.castShadow = true;
        chairGroup.add(back);
        
        // Legs
        const legPositions = [
            [-0.2, 0.225, -0.2], [0.2, 0.225, -0.2],
            [-0.2, 0.225, 0.2], [0.2, 0.225, 0.2]
        ];
        
        legPositions.forEach(pos => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.45, 8), material);
            leg.position.set(...pos);
            chairGroup.add(leg);
        });
        
        chairGroup.position.set(x, y, z);
        this.scene.add(chairGroup);
    }
    
    addSurgicalLight(x, y, z) {
        const lightGroup = new THREE.Group();
        
        const metalMaterial = new THREE.MeshStandardMaterial({
            color: 0xcccccc,
            roughness: 0.3,
            metalness: 0.8
        });
        
        // Light housing
        const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 0.2, 16), metalMaterial);
        housing.castShadow = true;
        lightGroup.add(housing);
        
        // Light bulb (emissive)
        const bulbMaterial = new THREE.MeshBasicMaterial({ color: 0xffffee });
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), bulbMaterial);
        bulb.position.y = -0.15;
        lightGroup.add(bulb);
        
        // Arm
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), metalMaterial);
        arm.position.y = 0.5;
        lightGroup.add(arm);
        
        lightGroup.position.set(x, y, z);
        this.scene.add(lightGroup);
    }
    
    addMorgueTray(x, y, z) {
        const trayMaterial = new THREE.MeshStandardMaterial({
            color: 0x8a8a9a,
            roughness: 0.4,
            metalness: 0.7
        });
        
        const tray = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.1, 0.7), trayMaterial);
        tray.position.set(x, y, z);
        tray.castShadow = true;
        this.scene.add(tray);
        
        // Legs
        for (let i = 0; i < 4; i++) {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, y, 8), trayMaterial);
            const offsetX = i < 2 ? -0.9 : 0.9;
            const offsetZ = i % 2 === 0 ? -0.3 : 0.3;
            leg.position.set(x + offsetX, y/2, z + offsetZ);
            this.scene.add(leg);
        }
    }
    
    addLabEquipment(x, y, z) {
        const equipmentGroup = new THREE.Group();
        
        // Beakers, microscopes, etc. (simplified)
        const glassMaterial = new THREE.MeshStandardMaterial({
            color: 0xaaccff,
            roughness: 0.2,
            metalness: 0.1,
            transparent: true,
            opacity: 0.7
        });
        
        const beaker = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 16), glassMaterial);
        beaker.position.y = 0.15;
        beaker.castShadow = true;
        equipmentGroup.add(beaker);
        
        equipmentGroup.position.set(x, y, z);
        this.scene.add(equipmentGroup);
    }
    
    addScatteredPapers(x, y, z) {
        const paperMaterial = new THREE.MeshStandardMaterial({
            color: 0xffffff,
            roughness: 0.9
        });
        
        for (let i = 0; i < 10; i++) {
            const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.25), paperMaterial);
            paper.rotation.x = -Math.PI / 2;
            paper.rotation.z = Math.random() * Math.PI;
            paper.position.set(
                x + (Math.random() - 0.5) * 2,
                y,
                z + (Math.random() - 0.5) * 2
            );
            paper.receiveShadow = true;
            this.scene.add(paper);
        }
    }
    
    addBloodStain(x, y, z) {
        const stainMaterial = new THREE.MeshBasicMaterial({
            color: 0x8b0000,
            transparent: true,
            opacity: 0.8
        });
        
        const stain = new THREE.Mesh(new THREE.CircleGeometry(0.3 + Math.random() * 0.2, 16), stainMaterial);
        stain.rotation.x = -Math.PI / 2;
        stain.position.set(x, y, z);
        this.scene.add(stain);
    }
    
    addBrokenGlass(x, y, z) {
        const glassMaterial = new THREE.MeshStandardMaterial({
            color: 0xaaddff,
            roughness: 0.1,
            metalness: 0.3,
            transparent: true,
            opacity: 0.6
        });
        
        for (let i = 0; i < 8; i++) {
            const shard = new THREE.Mesh(new THREE.TetrahedronGeometry(0.05 + Math.random() * 0.05), glassMaterial);
            shard.position.set(
                x + (Math.random() - 0.5) * 0.5,
                y,
                z + (Math.random() - 0.5) * 0.5
            );
            shard.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            this.scene.add(shard);
        }
    }
    
    addBarrel(x, y, z) {
        const barrelMaterial = new THREE.MeshStandardMaterial({
            color: 0x4a3a2a,
            roughness: 0.8
        });
        
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1, 16), barrelMaterial);
        barrel.position.set(x, y + 0.5, z);
        barrel.castShadow = true;
        this.scene.add(barrel);
    }
    
    addCrate(x, y, z) {
        const crateMaterial = new THREE.MeshStandardMaterial({
            color: 0x6a5a4a,
            roughness: 0.9
        });
        
        const crate = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), crateMaterial);
        crate.position.set(x, y + 0.4, z);
        crate.castShadow = true;
        this.scene.add(crate);
    }
    
    addLighting() {
        // Ambient light (very dim for horror atmosphere)
        const ambientLight = new THREE.AmbientLight(0x404040, 0.3);
        this.scene.add(ambientLight);
        
        // Add flickering fluorescent lights in corridors
        this.addFluorescentLight(0, 3.8, 10);
        this.addFluorescentLight(0, 3.8, 25);
        this.addFluorescentLight(0, 3.8, 40);
        this.addFluorescentLight(0, 3.8, 55);
        this.addFluorescentLight(0, 3.8, 70);
        this.addFluorescentLight(0, 3.8, 85);
        this.addFluorescentLight(0, 3.8, 100);
        
        // Add emergency lights (red)
        this.addEmergencyLight(-8, 3.5, 15);
        this.addEmergencyLight(8, 3.5, 35);
        this.addEmergencyLight(-8, 3.5, 65);
        
        // Add point lights in rooms
        this.addRoomLight(-15, 3.5, 10);
        this.addRoomLight(15, 3.5, 10);
        this.addRoomLight(0, 3.5, 50);
    }
    
    addFluorescentLight(x, y, z) {
        const lightGroup = new THREE.Group();
        
        // Light fixture
        const fixtureMaterial = new THREE.MeshStandardMaterial({
            color: 0xcccccc,
            roughness: 0.5,
            metalness: 0.6
        });
        
        const fixture = new THREE.Mesh(new THREE.BoxGeometry(3, 0.1, 0.5), fixtureMaterial);
        fixture.castShadow = true;
        lightGroup.add(fixture);
        
        // Fluorescent tube light
        const tubeLight = new THREE.PointLight(0xffffee, 0.8, 15);
        tubeLight.position.y = -0.2;
        tubeLight.castShadow = true;
        lightGroup.add(tubeLight);
        
        // Store reference for flickering
        tubeLight.userData = {
            isFlickering: true,
            baseIntensity: 0.8,
            flickerTimer: Math.random() * 5
        };
        
        this.lights.push(tubeLight);
        
        lightGroup.position.set(x, y, z);
        this.scene.add(lightGroup);
    }
    
    addEmergencyLight(x, y, z) {
        const emergencyLight = new THREE.PointLight(0xff0000, 0.5, 10);
        emergencyLight.position.set(x, y, z);
        emergencyLight.castShadow = true;
        
        emergencyLight.userData = {
            isFlickering: true,
            baseIntensity: 0.5,
            flickerTimer: Math.random() * 3
        };
        
        this.lights.push(emergencyLight);
        this.scene.add(emergencyLight);
    }
    
    addRoomLight(x, y, z) {
        const roomLight = new THREE.PointLight(0xffffee, 0.6, 12);
        roomLight.position.set(x, y, z);
        roomLight.castShadow = true;
        this.scene.add(roomLight);
        this.lights.push(roomLight);
    }
    
    addParticles() {
        // Dust particles
        const dustGeometry = new THREE.BufferGeometry();
        const dustCount = 500;
        const positions = new Float32Array(dustCount * 3);
        
        for (let i = 0; i < dustCount * 3; i += 3) {
            positions[i] = (Math.random() - 0.5) * 100;
            positions[i + 1] = Math.random() * 4;
            positions[i + 2] = (Math.random() - 0.5) * 100;
        }
        
        dustGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
        
        const dustMaterial = new THREE.PointsMaterial({
            color: 0xffffff,
            size: 0.05,
            transparent: true,
            opacity: 0.3
        });
        
        const dustParticles = new THREE.Points(dustGeometry, dustMaterial);
        this.scene.add(dustParticles);
        this.particles.push({ mesh: dustParticles, type: 'dust' });
    }
    
    update(deltaTime) {
        // Update flickering lights
        this.lights.forEach(light => {
            if (light.userData.isFlickering) {
                light.userData.flickerTimer -= deltaTime;
                
                if (light.userData.flickerTimer <= 0) {
                    // Random flicker
                    if (Math.random() < 0.3) {
                        light.intensity = light.userData.baseIntensity * (0.5 + Math.random() * 0.5);
                    } else {
                        light.intensity = light.userData.baseIntensity;
                    }
                    
                    light.userData.flickerTimer = 0.1 + Math.random() * 0.5;
                }
            }
        });
        
        // Update particle systems
        this.particles.forEach(particle => {
            if (particle.type === 'dust') {
                const positions = particle.mesh.geometry.attributes.position.array;
                
                for (let i = 1; i < positions.length; i += 3) {
                    positions[i] -= deltaTime * 0.1; // Slowly fall
                    
                    if (positions[i] < 0) {
                        positions[i] = 4; // Reset to top
                    }
                }
                
                particle.mesh.geometry.attributes.position.needsUpdate = true;
            }
        });
    }
}

export { World };
