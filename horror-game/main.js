/**
 * ABANDONED - Horror Experience
 * Main Game Controller
 * 
 * This is the central hub that initializes and manages all game systems.
 */

import { Player } from './player.js';
import { Enemy, EnemyAI } from './enemy.js';
import { World } from './world.js';
import { Inventory } from './inventory.js';
import { MissionSystem } from './mission.js';
import { SaveSystem } from './save.js';
import { AudioManager } from './audio.js';
import { LightingManager } from './lighting.js';
import { EffectsManager } from './effects.js';
import { UIManager } from './ui.js';
import { PhysicsSystem } from './physics.js';

class Game {
    constructor() {
        // Core Three.js components
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.controls = null;
        
        // Game systems
        this.player = null;
        this.enemy = null;
        this.world = null;
        this.inventory = null;
        this.missionSystem = null;
        this.saveSystem = null;
        this.audioManager = null;
        this.lightingManager = null;
        this.effectsManager = null;
        this.uiManager = null;
        this.physicsSystem = null;
        
        // Game state
        this.isPlaying = false;
        this.isPaused = false;
        this.gameState = 'menu'; // menu, playing, paused, gameover
        this.currentMission = 0;
        
        // Performance tracking
        this.clock = new THREE.Clock();
        this.fps = 60;
        this.frameCount = 0;
        this.lastFpsUpdate = 0;
        
        // Settings
        this.settings = {
            quality: 'medium',
            bloom: true,
            shadows: true,
            fog: true,
            masterVolume: 80,
            musicVolume: 60,
            sfxVolume: 80,
            sensitivity: 5,
            invertY: false
        };
        
        // Initialize
        this.init();
    }
    
    async init() {
        try {
            // Update loading screen
            this.updateLoadingProgress(10, 'Initializing Three.js...');
            
            // Setup Three.js scene
            this.setupScene();
            
            this.updateLoadingProgress(30, 'Creating world...');
            
            // Initialize game systems
            this.world = new World(this.scene, this.settings);
            
            this.updateLoadingProgress(50, 'Loading player...');
            
            this.player = new Player(this.scene, this.camera, this.settings);
            
            this.updateLoadingProgress(60, 'Setting up lighting...');
            
            this.lightingManager = new LightingManager(this.scene, this.settings);
            
            this.updateLoadingProgress(70, 'Initializing effects...');
            
            this.effectsManager = new EffectsManager(this.renderer, this.scene, this.camera, this.settings);
            
            this.updateLoadingProgress(80, 'Loading audio...');
            
            this.audioManager = new AudioManager(this.settings);
            
            this.updateLoadingProgress(85, 'Setting up UI...');
            
            this.uiManager = new UIManager(this);
            
            this.updateLoadingProgress(90, 'Initializing physics...');
            
            this.physicsSystem = new PhysicsSystem(this.scene);
            
            this.updateLoadingProgress(95, 'Finalizing...');
            
            this.inventory = new Inventory(this);
            this.missionSystem = new MissionSystem(this);
            this.saveSystem = new SaveSystem(this);
            
            // Setup enemy (will be spawned when needed)
            this.enemy = new Enemy(this.scene, this.settings);
            
            // Event listeners
            this.setupEventListeners();
            
            // Hide loading screen, show main menu
            this.updateLoadingProgress(100, 'Complete!');
            setTimeout(() => {
                document.getElementById('loadingScreen').classList.remove('active');
                document.getElementById('mainMenu').classList.add('active');
            }, 500);
            
            // Start render loop
            this.animate();
            
        } catch (error) {
            console.error('Initialization error:', error);
            document.getElementById('loadingText').textContent = 'Error: ' + error.message;
        }
    }
    
    setupScene() {
        // Create scene
        this.scene = new THREE.Scene();
        this.scene.name = 'MainScene';
        
        // Create camera
        this.camera = new THREE.PerspectiveCamera(
            75, // FOV
            window.innerWidth / window.innerHeight, // Aspect ratio
            0.1, // Near clipping plane
            1000 // Far clipping plane
        );
        this.camera.position.set(0, 1.7, 0); // Eye level
        
        // Create renderer
        this.renderer = new THREE.WebGLRenderer({
            antialias: true,
            powerPreference: 'high-performance'
        });
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        this.renderer.shadowMap.enabled = this.settings.shadows;
        this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
        this.renderer.toneMappingExposure = 1.0;
        this.renderer.outputEncoding = THREE.sRGBEncoding;
        
        // Add canvas to DOM
        const container = document.getElementById('canvasContainer');
        container.innerHTML = '';
        container.appendChild(this.renderer.domElement);
        
        // Setup PointerLockControls
        this.setupControls();
        
        // Handle window resize
        window.addEventListener('resize', () => this.onWindowResize(), false);
    }
    
    setupControls() {
        // Create pointer lock controls
        this.controls = new THREE.PointerLockControls(this.camera, document.body);
        
        this.controls.addEventListener('lock', () => {
            if (this.gameState === 'playing') {
                this.isPaused = false;
            }
        });
        
        this.controls.addEventListener('unlock', () => {
            if (this.gameState === 'playing' && !this.isPaused) {
                this.pauseGame();
            }
        });
    }
    
    setupEventListeners() {
        // Keyboard input
        document.addEventListener('keydown', (e) => this.onKeyDown(e));
        document.addEventListener('keyup', (e) => this.onKeyUp(e));
        
        // Mouse input
        document.addEventListener('mousedown', (e) => this.onMouseDown(e));
        document.addEventListener('mouseup', (e) => this.onMouseUp(e));
        
        // Menu buttons
        this.setupMenuListeners();
    }
    
    setupMenuListeners() {
        // Main menu
        document.getElementById('newGameBtn').addEventListener('click', () => this.startNewGame());
        document.getElementById('loadGameBtn').addEventListener('click', () => this.loadGame());
        document.getElementById('settingsBtn').addEventListener('click', () => this.showSettings());
        
        // Settings menu
        document.getElementById('settingsBackBtn').addEventListener('click', () => this.hideSettings());
        
        // Pause menu
        document.getElementById('resumeBtn').addEventListener('click', () => this.resumeGame());
        document.getElementById('saveGameBtn').addEventListener('click', () => this.saveGame());
        document.getElementById('loadGamePauseBtn').addEventListener('click', () => this.loadGame());
        document.getElementById('settingsPauseBtn').addEventListener('click', () => this.showSettings());
        document.getElementById('mainMenuPauseBtn').addEventListener('click', () => this.showMainMenu());
        
        // Inventory
        document.getElementById('closeInvBtn').addEventListener('click', () => this.closeInventory());
        
        // Game over
        document.getElementById('respawnBtn').addEventListener('click', () => this.respawn());
        document.getElementById('gameOverMainMenuBtn').addEventListener('click', () => this.showMainMenu());
        
        // Mission complete
        document.getElementById('continueMissionBtn').addEventListener('click', () => this.continueFromMissionComplete());
    }
    
    onKeyDown(event) {
        if (!this.isPlaying || this.isPaused) return;
        
        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.player.moveForward = true;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.player.moveBackward = true;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.player.moveLeft = true;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.player.moveRight = true;
                break;
            case 'ShiftLeft':
                this.player.isSprinting = true;
                break;
            case 'ControlLeft':
                this.player.isCrouching = true;
                break;
            case 'KeyQ':
                this.player.leanLeft = true;
                break;
            case 'KeyE':
                this.player.leanRight = true;
                break;
            case 'Space':
                if (this.player.canJump()) {
                    this.player.jump();
                }
                break;
            case 'KeyF':
                this.toggleFlashlight();
                break;
            case 'KeyI':
                this.toggleInventory();
                break;
            case 'Escape':
                if (!this.uiManager.isInventoryOpen) {
                    this.pauseGame();
                }
                break;
            case 'Digit1':
            case 'Digit2':
            case 'Digit3':
            case 'Digit4':
            case 'Digit5':
                this.inventory.useQuickSlot(parseInt(event.code.replace('Digit', '')) - 1);
                break;
        }
    }
    
    onKeyUp(event) {
        if (!this.isPlaying) return;
        
        switch (event.code) {
            case 'KeyW':
            case 'ArrowUp':
                this.player.moveForward = false;
                break;
            case 'KeyS':
            case 'ArrowDown':
                this.player.moveBackward = false;
                break;
            case 'KeyA':
            case 'ArrowLeft':
                this.player.moveLeft = false;
                break;
            case 'KeyD':
            case 'ArrowRight':
                this.player.moveRight = false;
                break;
            case 'ShiftLeft':
                this.player.isSprinting = false;
                break;
            case 'ControlLeft':
                this.player.isCrouching = false;
                break;
            case 'KeyQ':
                this.player.leanLeft = false;
                break;
            case 'KeyE':
                this.player.leanRight = false;
                break;
        }
    }
    
    onMouseDown(event) {
        if (!this.isPlaying || this.isPaused) return;
        
        if (event.button === 0) { // Left click
            this.player.isAttacking = true;
            // Could be used for melee attack or using item
        } else if (event.button === 2) { // Right click
            // Aim down sights or secondary action
        }
    }
    
    onMouseUp(event) {
        if (event.button === 0) {
            this.player.isAttacking = false;
        }
    }
    
    toggleFlashlight() {
        if (this.player && this.player.flashlight) {
            this.player.flashlight.visible = !this.player.flashlight.visible;
            this.player.flashlightIntensity = this.player.flashlight.visible ? 1.0 : 0.0;
            
            const statusEl = document.getElementById('flashlightStatus');
            if (this.player.flashlight.visible) {
                statusEl.textContent = 'ON';
                statusEl.classList.remove('off');
            } else {
                statusEl.textContent = 'OFF';
                statusEl.classList.add('off');
            }
        }
    }
    
    toggleInventory() {
        if (!this.isPlaying || this.isPaused) return;
        
        this.uiManager.toggleInventory();
        
        if (this.uiManager.isInventoryOpen) {
            this.controls.unlock();
        } else {
            this.controls.lock();
        }
    }
    
    closeInventory() {
        this.uiManager.closeInventory();
        this.controls.lock();
    }
    
    startNewGame() {
        document.getElementById('mainMenu').classList.remove('active');
        document.getElementById('hud').classList.remove('hidden');
        
        this.gameState = 'playing';
        this.isPlaying = true;
        this.isPaused = false;
        
        // Reset player position to starting room
        this.player.reset();
        
        // Initialize first mission
        this.missionSystem.startMission(0);
        
        // Lock pointer
        this.controls.lock();
        
        // Play ambient sound
        this.audioManager.playAmbient('hospital_ambience');
    }
    
    loadGame() {
        const savedData = this.saveSystem.load();
        if (savedData) {
            this.applySavedState(savedData);
            document.getElementById('mainMenu').classList.remove('active');
            document.getElementById('hud').classList.remove('hidden');
            this.gameState = 'playing';
            this.isPlaying = true;
            this.controls.lock();
        } else {
            alert('No save file found!');
        }
    }
    
    applySavedState(savedData) {
        // Apply saved player state
        this.player.position.copy(savedData.player.position);
        this.player.health = savedData.player.health;
        this.player.stamina = savedData.player.stamina;
        this.player.sanity = savedData.player.sanity;
        
        // Apply saved inventory
        this.inventory.items = savedData.inventory;
        
        // Apply saved mission state
        this.currentMission = savedData.currentMission;
        this.missionSystem.missions = savedData.missions;
        
        // Update UI
        this.uiManager.updateHUD();
        this.uiManager.updateObjective(this.missionSystem.getCurrentObjective());
    }
    
    saveGame() {
        this.saveSystem.save();
        this.uiManager.showMessage('Game Saved');
        setTimeout(() => {
            this.resumeGame();
        }, 500);
    }
    
    pauseGame() {
        if (!this.isPlaying) return;
        
        this.isPaused = true;
        this.gameState = 'paused';
        this.controls.unlock();
        
        document.getElementById('pauseMenu').classList.add('active');
    }
    
    resumeGame() {
        if (!this.isPlaying) return;
        
        this.isPaused = false;
        this.gameState = 'playing';
        this.controls.lock();
        
        document.getElementById('pauseMenu').classList.remove('active');
    }
    
    showSettings() {
        document.getElementById('mainMenu').classList.remove('active');
        document.getElementById('pauseMenu').classList.remove('active');
        document.getElementById('settingsMenu').classList.add('active');
    }
    
    hideSettings() {
        document.getElementById('settingsMenu').classList.remove('active');
        
        if (this.isPlaying) {
            document.getElementById('pauseMenu').classList.add('active');
        } else {
            document.getElementById('mainMenu').classList.add('active');
        }
    }
    
    showMainMenu() {
        this.gameState = 'menu';
        this.isPlaying = false;
        this.isPaused = false;
        
        document.getElementById('pauseMenu').classList.remove('active');
        document.getElementById('gameOverScreen').classList.remove('active');
        document.getElementById('hud').classList.add('hidden');
        document.getElementById('mainMenu').classList.add('active');
        
        this.controls.unlock();
    }
    
    gameOver(reason = 'Unknown cause') {
        this.gameState = 'gameover';
        this.isPlaying = false;
        
        document.getElementById('deathReason').textContent = reason;
        document.getElementById('gameOverScreen').classList.add('active');
        
        this.audioManager.stopAll();
        this.audioManager.playSFX('death');
    }
    
    respawn() {
        document.getElementById('gameOverScreen').classList.remove('active');
        document.getElementById('hud').classList.remove('hidden');
        
        this.player.reset();
        this.player.health = 100;
        this.player.sanity = 100;
        
        this.gameState = 'playing';
        this.isPlaying = true;
        
        this.controls.lock();
        this.uiManager.updateHUD();
    }
    
    missionComplete(missionIndex) {
        this.gameState = 'mission_complete';
        
        const mission = this.missionSystem.missions[missionIndex];
        document.getElementById('missionName').textContent = mission.name;
        document.getElementById('missionCompleteScreen').classList.add('active');
        
        this.audioManager.stopAll();
        this.audioManager.playSFX('mission_complete');
    }
    
    continueFromMissionComplete() {
        document.getElementById('missionCompleteScreen').classList.remove('active');
        document.getElementById('hud').classList.remove('hidden');
        
        this.currentMission++;
        if (this.currentMission < this.missionSystem.missions.length) {
            this.missionSystem.startMission(this.currentMission);
        }
        
        this.gameState = 'playing';
        this.isPlaying = true;
        
        this.controls.lock();
    }
    
    updateLoadingProgress(progress, text) {
        const bar = document.getElementById('loadingBar');
        const loadingText = document.getElementById('loadingText');
        
        bar.style.width = progress + '%';
        loadingText.textContent = text;
    }
    
    onWindowResize() {
        this.camera.aspect = window.innerWidth / window.innerHeight;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(window.innerWidth, window.innerHeight);
        
        if (this.effectsManager && this.effectsManager.composer) {
            this.effectsManager.composer.setSize(window.innerWidth, window.innerHeight);
        }
    }
    
    updateFPS(deltaTime) {
        this.frameCount++;
        const currentTime = performance.now();
        
        if (currentTime - this.lastFpsUpdate >= 1000) {
            this.fps = this.frameCount;
            this.frameCount = 0;
            this.lastFpsUpdate = currentTime;
        }
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        const deltaTime = this.clock.getDelta();
        
        // Update FPS counter
        this.updateFPS(deltaTime);
        
        // Only update game logic if playing and not paused
        if (this.isPlaying && !this.isPaused) {
            // Update player
            this.player.update(deltaTime);
            
            // Update enemy AI
            if (this.enemy && this.enemy.isActive) {
                this.enemy.update(deltaTime, this.player);
            }
            
            // Update world animations
            if (this.world) {
                this.world.update(deltaTime);
            }
            
            // Update physics
            if (this.physicsSystem) {
                this.physicsSystem.update(deltaTime);
            }
            
            // Update audio with player position
            if (this.audioManager) {
                this.audioManager.updateListenerPosition(this.camera.position);
            }
            
            // Check for interactions
            this.checkInteractions();
            
            // Render with post-processing
            if (this.effectsManager && this.effectsManager.composer) {
                this.effectsManager.composer.render();
            } else {
                this.renderer.render(this.scene, this.camera);
            }
        } else {
            // Still render in menus for background effects
            this.renderer.render(this.scene, this.camera);
        }
    }
    
    checkInteractions() {
        // Raycast from center of screen to detect interactable objects
        const raycaster = new THREE.Raycaster();
        const center = new THREE.Vector2(0, 0);
        raycaster.setFromCamera(center, this.camera);
        
        // Get all interactable objects
        const interactables = this.scene.children.filter(obj => obj.userData.interactable);
        const intersects = raycaster.intersectObjects(interactables, true);
        
        const promptEl = document.getElementById('interactionPrompt');
        const promptText = document.getElementById('promptText');
        
        if (intersects.length > 0 && intersects[0].distance < 3) {
            const object = intersects[0].object;
            promptEl.classList.add('visible');
            
            if (object.userData.interactionType === 'pickup') {
                promptText.textContent = 'Pick up ' + object.userData.itemName;
            } else if (object.userData.interactionType === 'open') {
                promptText.textContent = 'Open';
            } else if (object.userData.interactionType === 'use') {
                promptText.textContent = 'Use';
            } else {
                promptText.textContent = 'Interact';
            }
            
            // Store current interactable for E key press
            this.currentInteractable = object;
        } else {
            promptEl.classList.remove('visible');
            this.currentInteractable = null;
        }
    }
}

// Initialize game when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.game = new Game();
});

export { Game };
