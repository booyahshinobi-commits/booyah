/**
 * ABANDONED - Horror Experience
 * Lighting Manager
 */

class LightingManager {
    constructor(scene, settings) {
        this.scene = scene;
        this.settings = settings;
        
        this.lights = [];
        this.flickeringLights = [];
        this.dynamicLights = [];
        
        this.setupLighting();
    }
    
    setupLighting() {
        // Ambient light (very dim for horror atmosphere)
        this.ambientLight = new THREE.AmbientLight(0x404040, 0.2);
        this.scene.add(this.ambientLight);
        
        // Hemisphere light for subtle sky/ground color variation
        const hemiLight = new THREE.HemisphereLight(0x404040, 0x1a1a1a, 0.3);
        this.scene.add(hemiLight);
        this.lights.push(hemiLight);
    }
    
    createFlickeringLight(position, color = 0xffffee, intensity = 1.0, range = 15) {
        const light = new THREE.PointLight(color, intensity, range);
        light.position.copy(position);
        light.castShadow = true;
        light.shadow.mapSize.width = 512;
        light.shadow.mapSize.height = 512;
        
        light.userData = {
            isFlickering: true,
            baseIntensity: intensity,
            flickerSpeed: 0.5 + Math.random() * 2,
            flickerTimer: Math.random() * 5,
            isBroken: Math.random() < 0.2 // 20% chance of being broken
        };
        
        this.scene.add(light);
        this.lights.push(light);
        this.flickeringLights.push(light);
        
        return light;
    }
    
    createFlashlightAttachment(object, offset = new THREE.Vector3(0, 0, 0)) {
        const flashlight = new THREE.SpotLight(0xffffee, 0);
        flashlight.position.copy(offset);
        flashlight.angle = Math.PI / 6;
        flashlight.penumbra = 0.3;
        flashlight.decay = 2;
        flashlight.distance = 30;
        flashlight.castShadow = true;
        flashlight.shadow.mapSize.width = 1024;
        flashlight.shadow.mapSize.height = 1024;
        
        object.add(flashlight);
        this.lights.push(flashlight);
        this.dynamicLights.push(flashlight);
        
        return flashlight;
    }
    
    createEmergencyLight(position, color = 0xff0000) {
        const light = new THREE.PointLight(color, 0.5, 10);
        light.position.copy(position);
        light.castShadow = true;
        
        light.userData = {
            isFlickering: true,
            baseIntensity: 0.5,
            flickerSpeed: 1.0,
            flickerTimer: Math.random() * 3
        };
        
        this.scene.add(light);
        this.lights.push(light);
        this.flickeringLights.push(light);
        
        return light;
    }
    
    createVolumetricLight(position, direction, color = 0xffffff, intensity = 1.0) {
        // Simplified volumetric effect using spotlight with fog
        const light = new THREE.SpotLight(color, intensity);
        light.position.copy(position);
        light.target.position.copy(direction);
        light.angle = Math.PI / 8;
        light.penumbra = 0.5;
        light.distance = 20;
        light.castShadow = true;
        
        this.scene.add(light);
        this.scene.add(light.target);
        this.lights.push(light);
        
        return light;
    }
    
    update(deltaTime, time) {
        // Update flickering lights
        this.flickeringLights.forEach(light => {
            if (light.userData.isFlickering) {
                light.userData.flickerTimer -= deltaTime;
                
                if (light.userData.flickerTimer <= 0) {
                    if (light.userData.isBroken) {
                        // Broken lights flicker erratically
                        if (Math.random() < 0.7) {
                            light.intensity = 0;
                        } else {
                            light.intensity = light.userData.baseIntensity * (0.3 + Math.random() * 0.7);
                        }
                    } else {
                        // Normal flickering
                        const flickerAmount = Math.sin(time * light.userData.flickerSpeed) * 0.2;
                        light.intensity = light.userData.baseIntensity + flickerAmount;
                    }
                    
                    light.userData.flickerTimer = 0.05 + Math.random() * 0.15;
                }
            }
        });
        
        // Update dynamic lights (like flashlights)
        this.dynamicLights.forEach(light => {
            if (light.userData && light.userData.updateFunction) {
                light.userData.updateFunction(light, deltaTime, time);
            }
        });
    }
    
    setAmbientIntensity(intensity) {
        if (this.ambientLight) {
            this.ambientLight.intensity = intensity;
        }
    }
    
    toggleLight(light, enabled) {
        if (light) {
            light.visible = enabled;
            if (enabled && light.userData && light.userData.baseIntensity) {
                light.intensity = light.userData.baseIntensity;
            } else if (!enabled) {
                if (light.userData && light.userData.baseIntensity) {
                    light.userData.savedIntensity = light.intensity;
                }
                light.intensity = 0;
            }
        }
    }
    
    createReflectionProbe(position, size = 10) {
        const probe = new THREE.ReflectionProbe();
        probe.position.copy(position);
        probe.size.set(size, size, size);
        
        this.scene.add(probe);
        return probe;
    }
}

export { LightingManager };
