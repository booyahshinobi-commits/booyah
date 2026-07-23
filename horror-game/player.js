/**
 * ABANDONED - Horror Experience
 * Player Controller
 * 
 * Handles first-person player movement, camera effects, and player state.
 */

class Player {
    constructor(scene, camera, settings) {
        this.scene = scene;
        this.camera = camera;
        this.settings = settings;
        
        // Player state
        this.health = 100;
        this.maxHealth = 100;
        this.stamina = 100;
        this.maxStamina = 100;
        this.sanity = 100;
        this.maxSanity = 100;
        
        // Movement state
        this.moveForward = false;
        this.moveBackward = false;
        this.moveLeft = false;
        this.moveRight = false;
        this.isSprinting = false;
        this.isCrouching = false;
        this.leanLeft = false;
        this.leanRight = false;
        this.isAttacking = false;
        
        // Physics
        this.velocity = new THREE.Vector3();
        this.direction = new THREE.Vector3();
        this.speed = 5.0;
        this.sprintMultiplier = 1.8;
        this.crouchMultiplier = 0.5;
        this.jumpForce = 5.0;
        this.gravity = 15.0;
        this.isGrounded = true;
        
        // Camera effects
        this.headBobTimer = 0;
        this.headBobAmount = 0.0;
        this.cameraSwayTimer = 0;
        this.breathingOffset = 0;
        this.breathingTimer = 0;
        this.screenShakeIntensity = 0;
        this.leanAmount = 0;
        
        // Flashlight
        this.flashlight = null;
        this.flashlightIntensity = 0;
        this.flashlightBattery = 100;
        
        // Create player components
        this.createFlashlight();
        
        // Starting position
        this.startPosition = new THREE.Vector3(0, 1.7, 0);
    }
    
    createFlashlight() {
        // Create flashlight spotlight attached to camera
        this.flashlight = new THREE.SpotLight(0xffffee, 0);
        this.flashlight.position.set(0.2, -0.2, 0);
        this.flashlight.angle = Math.PI / 6;
        this.flashlight.penumbra = 0.3;
        this.flashlight.decay = 2;
        this.flashlight.distance = 30;
        this.flashlight.castShadow = true;
        this.flashlight.shadow.mapSize.width = 1024;
        this.flashlight.shadow.mapSize.height = 1024;
        this.flashlight.shadow.camera.near = 0.5;
        this.flashlight.shadow.camera.far = 30;
        this.flashlight.shadow.bias = -0.0001;
        
        // Add to camera so it follows player view
        this.camera.add(this.flashlight);
        this.camera.add(this.flashlight.target);
        this.flashlight.target.position.set(0, 0, -1);
    }
    
    reset() {
        this.camera.position.copy(this.startPosition);
        this.velocity.set(0, 0, 0);
        this.health = this.maxHealth;
        this.stamina = this.maxStamina;
        this.sanity = this.maxSanity;
        this.isGrounded = true;
    }
    
    canJump() {
        return this.isGrounded && !this.isCrouching;
    }
    
    jump() {
        if (this.canJump()) {
            this.velocity.y = this.jumpForce;
            this.isGrounded = false;
            this.stamina -= 10;
        }
    }
    
    update(deltaTime) {
        // Update stamina
        this.updateStamina(deltaTime);
        
        // Update sanity based on environment
        this.updateSanity(deltaTime);
        
        // Handle movement
        this.handleMovement(deltaTime);
        
        // Apply gravity
        this.applyGravity(deltaTime);
        
        // Update camera effects
        this.updateCameraEffects(deltaTime);
        
        // Update flashlight
        this.updateFlashlight(deltaTime);
        
        // Check health
        if (this.health <= 0) {
            if (window.game) {
                window.game.gameOver('Bled out');
            }
        }
        
        // Check sanity
        if (this.sanity <= 0) {
            // Trigger hallucinations, sanity drain effects
            this.sanity = 0;
        }
    }
    
    updateStamina(deltaTime) {
        if (this.isSprinting && (this.moveForward || this.moveBackward || this.moveLeft || this.moveRight)) {
            this.stamina -= 25 * deltaTime;
        } else if (this.stamina < this.maxStamina) {
            this.stamina += 15 * deltaTime;
        }
        
        this.stamina = Math.max(0, Math.min(this.maxStamina, this.stamina));
        
        // Prevent sprinting when exhausted
        if (this.stamina < 10) {
            this.isSprinting = false;
        }
    }
    
    updateSanity(deltaTime) {
        // Sanity drains in dark areas or near enemies
        const lightLevel = this.getAmbientLightLevel();
        
        if (lightLevel < 0.3) {
            this.sanity -= 5 * deltaTime;
        } else if (lightLevel > 0.7) {
            this.sanity += 2 * deltaTime;
        }
        
        this.sanity = Math.max(0, Math.min(this.maxSanity, this.sanity));
    }
    
    getAmbientLightLevel() {
        // Simple approximation - could be improved with actual light sampling
        return this.flashlightIntensity > 0 ? 0.8 : 0.2;
    }
    
    handleMovement(deltaTime) {
        // Calculate movement direction
        this.direction.z = Number(this.moveForward) - Number(this.moveBackward);
        this.direction.x = Number(this.moveRight) - Number(this.moveLeft);
        this.direction.normalize();
        
        // Determine current speed
        let currentSpeed = this.speed;
        
        if (this.isSprinting && this.stamina > 10) {
            currentSpeed *= this.sprintMultiplier;
        } else if (this.isCrouching) {
            currentSpeed *= this.crouchMultiplier;
        }
        
        // Apply movement
        if (this.moveForward || this.moveBackward) {
            this.velocity.z = -this.direction.z * currentSpeed;
        } else {
            this.velocity.z = 0;
        }
        
        if (this.moveLeft || this.moveRight) {
            this.velocity.x = this.direction.x * currentSpeed;
        } else {
            this.velocity.x = 0;
        }
        
        // Move player
        const moveVector = new THREE.Vector3();
        
        // Forward/backward movement
        if (this.moveForward || this.moveBackward) {
            moveVector.add(this.camera.getWorldDirection(new THREE.Vector3()).multiplyScalar(-this.velocity.z * deltaTime));
        }
        
        // Strafe movement
        if (this.moveLeft || this.moveRight) {
            const rightVector = new THREE.Vector3();
            rightVector.crossVectors(this.camera.up, this.camera.getWorldDirection(new THREE.Vector3())).normalize();
            moveVector.add(rightVector.multiplyScalar(this.velocity.x * deltaTime));
        }
        
        // Apply horizontal movement (ignore y for now)
        this.camera.position.x += moveVector.x;
        this.camera.position.z += moveVector.z;
        
        // Update head bob
        if (this.moveForward || this.moveBackward || this.moveLeft || this.moveRight) {
            this.headBobAmount = this.isSprinting ? 0.15 : 0.08;
            if (this.isCrouching) {
                this.headBobAmount *= 0.5;
            }
        } else {
            this.headBobAmount = 0;
        }
    }
    
    applyGravity(deltaTime) {
        this.velocity.y -= this.gravity * deltaTime;
        
        // Apply vertical velocity
        this.camera.position.y += this.velocity.y * deltaTime;
        
        // Ground collision (simplified - floor at y = 1.7)
        const targetHeight = this.isCrouching ? 1.2 : 1.7;
        
        if (this.camera.position.y < targetHeight) {
            this.camera.position.y = targetHeight;
            this.velocity.y = 0;
            this.isGrounded = true;
        } else {
            this.isGrounded = false;
        }
    }
    
    updateCameraEffects(deltaTime) {
        // Head bob
        if (this.headBobAmount > 0 && this.isGrounded) {
            this.headBobTimer += deltaTime * (this.isSprinting ? 12 : 8);
            const bobY = Math.sin(this.headBobTimer) * this.headBobAmount;
            const bobX = Math.cos(this.headBobTimer * 0.5) * this.headBobAmount * 0.5;
            
            this.camera.position.y += bobY;
            this.camera.rotation.z = bobX * 0.1;
        }
        
        // Breathing effect
        this.breathingTimer += deltaTime * 1.5;
        this.breathingOffset = Math.sin(this.breathingTimer) * 0.002;
        this.camera.position.y += this.breathingOffset;
        
        // Screen shake decay
        if (this.screenShakeIntensity > 0) {
            this.screenShakeIntensity -= deltaTime * 2;
            if (this.screenShakeIntensity < 0) {
                this.screenShakeIntensity = 0;
            }
        }
        
        // Leaning
        const targetLean = this.leanLeft ? 0.15 : (this.leanRight ? -0.15 : 0);
        this.leanAmount += (targetLean - this.leanAmount) * deltaTime * 5;
        this.camera.rotation.z = this.leanAmount + (this.camera.rotation.z || 0);
        
        // Crouch height adjustment
        const targetHeight = this.isCrouching ? 1.2 : 1.7;
        const currentHeight = this.camera.position.y;
        if (Math.abs(currentHeight - targetHeight) > 0.01) {
            this.camera.position.y += (targetHeight - currentHeight) * deltaTime * 10;
        }
    }
    
    updateFlashlight(deltaTime) {
        // Smooth flashlight intensity transition
        const targetIntensity = this.flashlight.visible ? 1.0 : 0.0;
        this.flashlightIntensity += (targetIntensity - this.flashlightIntensity) * deltaTime * 10;
        this.flashlight.intensity = this.flashlightIntensity * 2;
        
        // Battery drain
        if (this.flashlight.visible) {
            this.flashlightBattery -= 2 * deltaTime;
            if (this.flashlightBattery <= 0) {
                this.flashlightBattery = 0;
                this.flashlight.visible = false;
            }
        }
        
        // Flicker effect in certain areas
        if (this.shouldFlicker()) {
            this.flashlight.intensity *= 0.7 + Math.random() * 0.6;
        }
    }
    
    shouldFlicker() {
        // Return true in areas where lights should flicker
        // This would be determined by the world/level design
        return false;
    }
    
    addScreenShake(intensity) {
        this.screenShakeIntensity = intensity;
    }
    
    takeDamage(amount, source = 'unknown') {
        this.health -= amount;
        this.addScreenShake(0.3);
        
        if (this.health <= 0) {
            if (window.game) {
                window.game.gameOver(`Killed by ${source}`);
            }
        }
    }
    
    addSanity(amount) {
        this.sanity = Math.min(this.maxSanity, this.sanity + amount);
    }
    
    drainSanity(amount) {
        this.sanity = Math.max(0, this.sanity - amount);
    }
    
    getPosition() {
        return this.camera.position.clone();
    }
    
    setPosition(position) {
        this.camera.position.copy(position);
    }
    
    getVelocity() {
        return this.velocity.clone();
    }
}

export { Player };
