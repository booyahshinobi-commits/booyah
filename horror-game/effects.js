/**
 * ABANDONED - Horror Experience
 * Effects Manager (Post-processing)
 */

class EffectsManager {
    constructor(renderer, scene, camera, settings) {
        this.renderer = renderer;
        this.scene = scene;
        this.camera = camera;
        this.settings = settings;
        
        this.composer = null;
        this.bloomPass = null;
        this.renderPass = null;
        
        // Effect parameters
        this.chromaticAberration = 0.0;
        this.vignetteStrength = 0.5;
        this.filmGrain = 0.1;
        this.scanlineIntensity = 0.0;
        
        this.setupPostProcessing();
    }
    
    setupPostProcessing() {
        try {
            // Create render pass
            this.renderPass = new THREE.RenderPass(this.scene, this.camera);
            
            // Create bloom pass
            if (this.settings.bloom) {
                this.bloomPass = new THREE.UnrealBloomPass(
                    new THREE.Vector2(window.innerWidth, window.innerHeight),
                    0.5,  // strength
                    0.3,  // radius
                    0.8   // threshold
                );
            }
            
            // Create effect composer
            this.composer = new THREE.EffectComposer(this.renderer);
            this.composer.addPass(this.renderPass);
            
            if (this.bloomPass) {
                this.composer.addPass(this.bloomPass);
            }
            
            // Add custom shader passes for additional effects
            this.addChromaticAberrationPass();
            this.addVignettePass();
            this.addFilmGrainPass();
            
        } catch (error) {
            console.warn('Post-processing not fully supported:', error);
        }
    }
    
    addChromaticAberrationPass() {
        // Simplified chromatic aberration would require custom shader
        // This is a placeholder for the effect
        this.chromaticAberrationEnabled = false;
    }
    
    addVignettePass() {
        // Vignette is handled in CSS overlay for performance
        this.vignetteEnabled = true;
    }
    
    addFilmGrainPass() {
        // Film grain is handled via CSS overlay
        this.filmGrainEnabled = true;
    }
    
    update(deltaTime, time) {
        // Update bloom intensity based on scene events
        if (this.bloomPass) {
            // Pulse bloom slightly for unease
            const baseStrength = 0.5;
            const pulse = Math.sin(time * 0.5) * 0.1;
            this.bloomPass.strength = baseStrength + pulse;
        }
    }
    
    setBloomEnabled(enabled) {
        if (!this.bloomPass || !this.composer) return;
        
        if (enabled) {
            // Re-add bloom pass if it was removed
            if (!this.composer.passes.includes(this.bloomPass)) {
                const index = this.composer.passes.indexOf(this.renderPass);
                this.composer.addPass(this.bloomPass);
            }
        } else {
            // Remove bloom pass
            const index = this.composer.passes.indexOf(this.bloomPass);
            if (index !== -1) {
                this.composer.removePass(this.bloomPass);
            }
        }
    }
    
    triggerScreenShake(intensity, duration) {
        // Screen shake would be implemented via camera offset
        this.screenShakeIntensity = intensity;
        this.screenShakeDuration = duration;
        this.screenShakeTimer = duration;
    }
    
    triggerChromaticAberration(amount, duration) {
        this.chromaticAberration = amount;
        setTimeout(() => {
            this.chromaticAberration = 0;
        }, duration * 1000);
    }
    
    triggerDistortion(amount, duration) {
        // Lens distortion effect
        this.distortionAmount = amount;
        setTimeout(() => {
            this.distortionAmount = 0;
        }, duration * 1000);
    }
    
    flashWhite(intensity = 1.0, duration = 0.1) {
        // Create temporary white flash overlay
        const flash = document.createElement('div');
        flash.style.position = 'fixed';
        flash.style.top = '0';
        flash.style.left = '0';
        flash.style.width = '100%';
        flash.style.height = '100%';
        flash.style.backgroundColor = 'white';
        flash.style.opacity = intensity;
        flash.style.pointerEvents = 'none';
        flash.style.zIndex = '9999';
        flash.style.transition = `opacity ${duration}s ease-out`;
        
        document.body.appendChild(flash);
        
        setTimeout(() => {
            flash.style.opacity = '0';
            setTimeout(() => {
                flash.remove();
            }, duration * 1000);
        }, 10);
    }
    
    flashRed(intensity = 0.5, duration = 0.2) {
        // Red flash for damage
        const flash = document.createElement('div');
        flash.style.position = 'fixed';
        flash.style.top = '0';
        flash.style.left = '0';
        flash.style.width = '100%';
        flash.style.height = '100%';
        flash.style.backgroundColor = 'red';
        flash.style.opacity = intensity;
        flash.style.pointerEvents = 'none';
        flash.style.zIndex = '9998';
        flash.style.transition = `opacity ${duration}s ease-out`;
        flash.style.mixBlendMode = 'overlay';
        
        document.body.appendChild(flash);
        
        setTimeout(() => {
            flash.style.opacity = '0';
            setTimeout(() => {
                flash.remove();
            }, duration * 1000);
        }, 10);
    }
    
    setFilmGrain(enabled) {
        this.filmGrainEnabled = enabled;
        // Would update shader uniform in full implementation
    }
    
    setVignette(enabled) {
        this.vignetteEnabled = enabled;
    }
    
    setSize(width, height) {
        if (this.composer) {
            this.composer.setSize(width, height);
        }
        
        if (this.bloomPass) {
            this.bloomPass.resolution.set(width, height);
        }
    }
}

export { EffectsManager };
