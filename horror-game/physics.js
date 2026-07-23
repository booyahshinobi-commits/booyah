/**
 * ABANDONED - Horror Experience
 * Physics System
 */

class PhysicsSystem {
    constructor(scene) {
        this.scene = scene;
        this.objects = [];
        this.gravity = -9.81;
        
        // Physics constants
        this.groundLevel = 0;
    }
    
    addPhysicsObject(mesh, mass = 1.0, friction = 0.98) {
        const physicsObj = {
            mesh: mesh,
            mass: mass,
            velocity: new THREE.Vector3(0, 0, 0),
            position: mesh.position.clone(),
            rotation: mesh.rotation.clone(),
            friction: friction,
            isKinematic: false,
            isTrigger: false,
            collider: this.createCollider(mesh)
        };
        
        this.objects.push(physicsObj);
        return physicsObj;
    }
    
    createCollider(mesh) {
        // Simple bounding box collider
        if (mesh.geometry && mesh.geometry.boundingBox) {
            return mesh.geometry.boundingBox.clone();
        }
        
        // Create bounding box from geometry
        const geometry = mesh.geometry;
        if (geometry) {
            geometry.computeBoundingBox();
            return geometry.boundingBox.clone();
        }
        
        return null;
    }
    
    update(deltaTime) {
        // Update all physics objects
        this.objects.forEach(obj => {
            if (!obj.isKinematic && obj.mass > 0) {
                this.applyGravity(obj, deltaTime);
                this.applyVelocity(obj, deltaTime);
                this.checkCollisions(obj);
                this.applyFriction(obj, deltaTime);
                
                // Update mesh position
                obj.mesh.position.copy(obj.position);
            }
        });
    }
    
    applyGravity(obj, deltaTime) {
        obj.velocity.y += this.gravity * deltaTime;
    }
    
    applyVelocity(obj, deltaTime) {
        obj.position.addScaledVector(obj.velocity, deltaTime);
    }
    
    checkCollisions(obj) {
        // Ground collision
        if (obj.position.y < this.groundLevel) {
            obj.position.y = this.groundLevel;
            obj.velocity.y = -obj.velocity.y * 0.3; // Bounce with damping
            
            // Stop if velocity is very small
            if (Math.abs(obj.velocity.y) < 0.1) {
                obj.velocity.y = 0;
            }
        }
        
        // Check collisions with other objects
        this.objects.forEach(other => {
            if (other !== obj && !other.isTrigger) {
                if (this.checkObjectCollision(obj, other)) {
                    this.resolveCollision(obj, other);
                }
            }
        });
    }
    
    checkObjectCollision(objA, objB) {
        if (!objA.collider || !objB.collider) return false;
        
        // Simple AABB collision check
        const aMin = new THREE.Vector3(
            objA.position.x - 0.5,
            objA.position.y - 0.5,
            objA.position.z - 0.5
        );
        const aMax = new THREE.Vector3(
            objA.position.x + 0.5,
            objA.position.y + 0.5,
            objA.position.z + 0.5
        );
        
        const bMin = new THREE.Vector3(
            objB.position.x - 0.5,
            objB.position.y - 0.5,
            objB.position.z - 0.5
        );
        const bMax = new THREE.Vector3(
            objB.position.x + 0.5,
            objB.position.y + 0.5,
            objB.position.z + 0.5
        );
        
        return !(aMax.x < bMin.x || aMin.x > bMax.x ||
                 aMax.y < bMin.y || aMin.y > bMax.y ||
                 aMax.z < bMin.z || aMin.z > bMax.z);
    }
    
    resolveCollision(objA, objB) {
        // Simple elastic collision response
        const relativeVelocity = new THREE.Vector3().subVectors(objA.velocity, objB.velocity);
        const normal = new THREE.Vector3().subVectors(objA.position, objB.position).normalize();
        
        const velocityAlongNormal = relativeVelocity.dot(normal);
        
        // Only resolve if objects are moving towards each other
        if (velocityAlongNormal > 0) return;
        
        const restitution = 0.5; // Bounciness
        const impulseScalar = -(1 + restitution) * velocityAlongNormal;
        const totalMass = objA.mass + objB.mass;
        
        const impulse = new THREE.Vector3().copy(normal).multiplyScalar(impulseScalar / totalMass);
        
        objA.velocity.addScaledVector(impulse, objB.mass);
        objB.velocity.addScaledVector(impulse, -objA.mass);
        
        // Separate objects slightly to prevent sticking
        const separation = 0.01;
        objA.position.addScaledVector(normal, separation);
        objB.position.addScaledVector(normal, -separation);
    }
    
    applyFriction(obj, deltaTime) {
        // Apply ground friction when on ground
        if (obj.position.y <= this.groundLevel + 0.01) {
            obj.velocity.x *= obj.friction;
            obj.velocity.z *= obj.friction;
        }
        
        // Air resistance
        obj.velocity.multiplyScalar(0.999);
    }
    
    applyForce(obj, force) {
        // F = ma, so a = F/m
        const acceleration = new THREE.Vector3().copy(force).divideScalar(obj.mass);
        obj.velocity.add(acceleration);
    }
    
    applyImpulse(obj, impulse) {
        // Immediate velocity change
        const velocityChange = new THREE.Vector3().copy(impulse).divideScalar(obj.mass);
        obj.velocity.add(velocityChange);
    }
    
    removePhysicsObject(mesh) {
        const index = this.objects.findIndex(obj => obj.mesh === mesh);
        if (index !== -1) {
            this.objects.splice(index, 1);
        }
    }
    
    clear() {
        this.objects = [];
    }
    
    raycast(origin, direction, maxDistance = 100) {
        // Simple raycast against physics objects
        const raycaster = new THREE.Raycaster(origin, direction);
        raycaster.far = maxDistance;
        
        const meshes = this.objects.map(obj => obj.mesh);
        const intersects = raycaster.intersectObjects(meshes);
        
        if (intersects.length > 0) {
            return {
                hit: true,
                point: intersects[0].point,
                distance: intersects[0].distance,
                object: this.objects.find(obj => obj.mesh === intersects[0].object)
            };
        }
        
        return { hit: false };
    }
}

export { PhysicsSystem };
