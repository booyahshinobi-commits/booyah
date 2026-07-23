/**
 * ABANDONED - Horror Experience
 * Enemy and AI System
 * 
 * Advanced enemy AI with patrol, investigation, search, and pursuit behaviors.
 */

class Enemy {
    constructor(scene, settings) {
        this.scene = scene;
        this.settings = settings;
        
        // Enemy state
        this.isActive = false;
        this.mesh = null;
        this.position = new THREE.Vector3();
        this.velocity = new THREE.Vector3();
        this.rotation = 0;
        
        // AI state
        this.state = 'idle'; // idle, patrol, investigate, pursue, attack, search
        this.currentStateTimer = 0;
        this.patrolIndex = 0;
        this.lastKnownPlayerPosition = null;
        this.investigatePosition = null;
        this.searchTarget = null;
        
        // Stats
        this.health = 100;
        this.speed = 3.5;
        this.sprintSpeed = 6.0;
        this.detectionRange = 15;
        this.hearingRange = 20;
        this.attackRange = 2.5;
        this.attackDamage = 25;
        this.attackCooldown = 0;
        
        // Aggression increases over time
        this.aggressionLevel = 0;
        this.maxAggression = 100;
        
        // Patrol waypoints
        this.patrolPoints = [];
        
        // Create enemy mesh
        this.createEnemy();
    }
    
    createEnemy() {
        // Create a simple humanoid figure (placeholder - would use GLTF in production)
        const group = new THREE.Group();
        
        // Body
        const bodyGeometry = new THREE.CapsuleGeometry(0.4, 1.2, 8, 16);
        const bodyMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a2a2a,
            roughness: 0.8,
            metalness: 0.2
        });
        const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
        body.castShadow = true;
        body.receiveShadow = true;
        group.add(body);
        
        // Head
        const headGeometry = new THREE.SphereGeometry(0.3, 16, 16);
        const headMaterial = new THREE.MeshStandardMaterial({
            color: 0x1a1a1a,
            roughness: 0.9,
            metalness: 0.1
        });
        const head = new THREE.Mesh(headGeometry, headMaterial);
        head.position.y = 0.9;
        head.castShadow = true;
        group.add(head);
        
        // Glowing eyes
        const eyeGeometry = new THREE.SphereGeometry(0.05, 8, 8);
        const eyeMaterial = new THREE.MeshBasicMaterial({
            color: 0xff0000,
            emissive: 0xff0000,
            emissiveIntensity: 2
        });
        
        const leftEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        leftEye.position.set(-0.1, 0.95, 0.25);
        group.add(leftEye);
        
        const rightEye = new THREE.Mesh(eyeGeometry, eyeMaterial);
        rightEye.position.set(0.1, 0.95, 0.25);
        group.add(rightEye);
        
        // Arms
        const armGeometry = new THREE.CapsuleGeometry(0.12, 0.7, 4, 8);
        const armMaterial = new THREE.MeshStandardMaterial({
            color: 0x2a2a2a,
            roughness: 0.8
        });
        
        const leftArm = new THREE.Mesh(armGeometry, armMaterial);
        leftArm.position.set(-0.5, 0.3, 0);
        leftArm.rotation.z = Math.PI / 8;
        leftArm.castShadow = true;
        group.add(leftArm);
        
        const rightArm = new THREE.Mesh(armGeometry, armMaterial);
        rightArm.position.set(0.5, 0.3, 0);
        rightArm.rotation.z = -Math.PI / 8;
        rightArm.castShadow = true;
        group.add(rightArm);
        
        // Point light for eerie glow
        this.enemyLight = new THREE.PointLight(0xff0000, 0.5, 8);
        this.enemyLight.position.set(0, 1, 0);
        group.add(this.enemyLight);
        
        this.mesh = group;
        this.mesh.visible = false; // Hidden until spawned
        this.scene.add(this.mesh);
    }
    
    spawn(position, patrolPoints = []) {
        this.position.copy(position);
        this.mesh.position.copy(position);
        this.mesh.visible = true;
        this.isActive = true;
        this.state = 'patrol';
        this.patrolPoints = patrolPoints;
        this.patrolIndex = 0;
        this.aggressionLevel = 0;
        this.health = 100;
    }
    
    despawn() {
        this.isActive = false;
        this.mesh.visible = false;
        this.state = 'idle';
    }
    
    update(deltaTime, player) {
        if (!this.isActive) return;
        
        // Update state machine
        this.updateStateMachine(deltaTime, player);
        
        // Update aggression
        this.updateAggression(deltaTime);
        
        // Update position
        this.updatePosition(deltaTime);
        
        // Update attack cooldown
        if (this.attackCooldown > 0) {
            this.attackCooldown -= deltaTime;
        }
        
        // Animate
        this.animate(deltaTime);
    }
    
    updateStateMachine(deltaTime, player) {
        const distanceToPlayer = this.position.distanceTo(player.getPosition());
        const canSeePlayer = this.hasLineOfSight(player.getPosition());
        
        switch (this.state) {
            case 'idle':
                this.currentStateTimer -= deltaTime;
                if (this.currentStateTimer <= 0) {
                    this.state = 'patrol';
                }
                if (canSeePlayer && distanceToPlayer < this.detectionRange) {
                    this.state = 'pursue';
                }
                break;
                
            case 'patrol':
                if (canSeePlayer && distanceToPlayer < this.detectionRange) {
                    this.state = 'pursue';
                    this.lastKnownPlayerPosition = player.getPosition().clone();
                } else if (this.hearSound(player.getPosition(), distanceToPlayer)) {
                    this.state = 'investigate';
                    this.investigatePosition = player.getPosition().clone();
                } else {
                    this.patrol(deltaTime);
                }
                break;
                
            case 'investigate':
                if (canSeePlayer && distanceToPlayer < this.detectionRange) {
                    this.state = 'pursue';
                    this.lastKnownPlayerPosition = player.getPosition().clone();
                } else if (this.investigatePosition && this.position.distanceTo(this.investigatePosition) < 1) {
                    // Arrived at investigate position, start searching
                    this.state = 'search';
                    this.searchTarget = this.investigatePosition;
                    this.currentStateTimer = 3; // Search for 3 seconds
                } else if (this.investigatePosition) {
                    this.moveTo(this.investigatePosition, deltaTime);
                }
                break;
                
            case 'search':
                this.currentStateTimer -= deltaTime;
                if (this.currentStateTimer <= 0) {
                    // Give up and return to patrol
                    this.state = 'patrol';
                    this.investigatePosition = null;
                    this.searchTarget = null;
                }
                if (canSeePlayer && distanceToPlayer < this.detectionRange) {
                    this.state = 'pursue';
                    this.lastKnownPlayerPosition = player.getPosition().clone();
                }
                break;
                
            case 'pursue':
                if (canSeePlayer && distanceToPlayer < this.detectionRange) {
                    this.lastKnownPlayerPosition = player.getPosition().clone();
                    
                    if (distanceToPlayer < this.attackRange && this.attackCooldown <= 0) {
                        this.state = 'attack';
                    }
                } else if (this.lastKnownPlayerPosition) {
                    // Go to last known position
                    if (this.position.distanceTo(this.lastKnownPlayerPosition) < 1) {
                        this.state = 'search';
                        this.searchTarget = this.lastKnownPlayerPosition;
                        this.currentStateTimer = 5;
                    } else {
                        this.moveTo(this.lastKnownPlayerPosition, deltaTime);
                    }
                } else {
                    this.state = 'patrol';
                }
                break;
                
            case 'attack':
                if (distanceToPlayer > this.attackRange || !canSeePlayer) {
                    this.state = 'pursue';
                } else if (this.attackCooldown <= 0) {
                    this.attack(player);
                }
                break;
        }
    }
    
    hasLineOfSight(targetPosition) {
        // Simple raycast check (would need proper raycasting in production)
        const direction = new THREE.Vector3().subVectors(targetPosition, this.position);
        const distance = direction.length();
        
        if (distance > this.detectionRange) return false;
        
        // In production, would raycast against world geometry
        return true;
    }
    
    hearSound(sourcePosition, distance) {
        // Player makes noise when sprinting or jumping
        if (window.game && window.game.player) {
            const player = window.game.player;
            const isMakingNoise = player.isSprinting || !player.isGrounded;
            
            if (isMakingNoise && distance < this.hearingRange) {
                return true;
            }
        }
        return false;
    }
    
    patrol(deltaTime) {
        if (this.patrolPoints.length === 0) {
            this.state = 'idle';
            this.currentStateTimer = 2 + Math.random() * 3;
            return;
        }
        
        const targetPoint = this.patrolPoints[this.patrolIndex];
        
        if (this.position.distanceTo(targetPoint) < 1) {
            // Reached waypoint, wait briefly then move to next
            this.patrolIndex = (this.patrolIndex + 1) % this.patrolPoints.length;
        } else {
            this.moveTo(targetPoint, deltaTime);
        }
    }
    
    moveTo(target, deltaTime) {
        const direction = new THREE.Vector3().subVectors(target, this.position);
        direction.y = 0; // Keep on ground level
        direction.normalize();
        
        const currentSpeed = this.aggressionLevel > 50 ? this.sprintSpeed : this.speed;
        
        this.velocity.x = direction.x * currentSpeed;
        this.velocity.z = direction.z * currentSpeed;
        
        // Rotate towards target
        const angle = Math.atan2(direction.x, direction.z);
        this.rotation = angle;
    }
    
    updatePosition(deltaTime) {
        this.position.x += this.velocity.x * deltaTime;
        this.position.z += this.velocity.z * deltaTime;
        
        this.mesh.position.copy(this.position);
        this.mesh.rotation.y = this.rotation;
        
        // Smooth velocity decay
        this.velocity.x *= 0.9;
        this.velocity.z *= 0.9;
    }
    
    updateAggression(deltaTime) {
        // Aggression increases over time and when player is near
        if (window.game && window.game.player) {
            const distance = this.position.distanceTo(window.game.player.getPosition());
            
            if (distance < this.detectionRange) {
                this.aggressionLevel += 10 * deltaTime;
            }
        }
        
        this.aggressionLevel = Math.min(this.maxAggression, this.aggressionLevel);
        
        // Speed increases with aggression
        this.speed = 3.5 + (this.aggressionLevel / 100) * 2;
    }
    
    attack(player) {
        this.attackCooldown = 1.5;
        player.takeDamage(this.attackDamage, 'monster');
        
        // Visual feedback
        this.enemyLight.intensity = 3;
        setTimeout(() => {
            if (this.enemyLight) {
                this.enemyLight.intensity = 0.5;
            }
        }, 200);
    }
    
    animate(deltaTime) {
        // Arm swing animation when moving
        if (Math.abs(this.velocity.x) > 0.1 || Math.abs(this.velocity.z) > 0.1) {
            const time = Date.now() * 0.005;
            const swingAmount = Math.sin(time) * 0.3;
            
            // Find and animate arms
            this.mesh.children.forEach(child => {
                if (child.geometry && child.geometry.type === 'CapsuleGeometry') {
                    if (child.position.x < 0) {
                        child.rotation.x = swingAmount;
                    } else if (child.position.x > 0) {
                        child.rotation.x = -swingAmount;
                    }
                }
            });
        }
        
        // Eye pulse
        const pulse = 1.5 + Math.sin(Date.now() * 0.003) * 0.5;
        this.mesh.children.forEach(child => {
            if (child.material && child.material.emissive) {
                child.material.emissiveIntensity = pulse;
            }
        });
    }
    
    takeDamage(amount) {
        this.health -= amount;
        
        if (this.health <= 0) {
            this.die();
        }
    }
    
    die() {
        this.despawn();
        // Could spawn death effect, drop items, etc.
    }
}

/**
 * Enemy AI Manager - Handles multiple enemies and spawn points
 */
class EnemyAI {
    constructor(scene, settings) {
        this.scene = scene;
        this.settings = settings;
        this.enemies = [];
        this.spawnPoints = [];
        this.maxActiveEnemies = 3;
    }
    
    addSpawnPoint(position, patrolPoints = []) {
        this.spawnPoints.push({
            position: position,
            patrolPoints: patrolPoints
        });
    }
    
    spawnEnemy(spawnPointIndex = 0) {
        if (spawnPointIndex >= this.spawnPoints.length) return null;
        
        const spawnData = this.spawnPoints[spawnPointIndex];
        const enemy = new Enemy(this.scene, this.settings);
        enemy.spawn(spawnData.position, spawnData.patrolPoints);
        
        this.enemies.push(enemy);
        return enemy;
    }
    
    update(deltaTime, player) {
        // Update all active enemies
        this.enemies.forEach(enemy => {
            if (enemy.isActive) {
                enemy.update(deltaTime, player);
            }
        });
        
        // Manage active enemy count
        const activeCount = this.enemies.filter(e => e.isActive).length;
        
        if (activeCount < this.maxActiveEnemies && this.spawnPoints.length > 0) {
            // Spawn additional enemies based on player position
            this.manageSpawns(player);
        }
    }
    
    manageSpawns(player) {
        // Spawn enemies ahead of player or in strategic positions
        // This is a simplified version - would be more sophisticated in production
        const playerPos = player.getPosition();
        
        this.spawnPoints.forEach((spawnPoint, index) => {
            const distance = spawnPoint.position.distanceTo(playerPos);
            
            // Spawn if far enough from player
            if (distance > 20 && distance < 50) {
                const existingEnemy = this.enemies.find(e => 
                    e.isActive && e.position.distanceTo(spawnPoint.position) < 5
                );
                
                if (!existingEnemy) {
                    this.spawnEnemy(index);
                }
            }
        });
    }
    
    removeAll() {
        this.enemies.forEach(enemy => {
            enemy.despawn();
            this.scene.remove(enemy.mesh);
        });
        this.enemies = [];
    }
}

export { Enemy, EnemyAI };
