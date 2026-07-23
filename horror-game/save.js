/**
 * ABANDONED - Horror Experience
 * Save System
 */

class SaveSystem {
    constructor(game) {
        this.game = game;
        this.saveKey = 'abandoned_horror_save';
        this.maxSaveSlots = 3;
    }
    
    save(slotIndex = 0) {
        const saveData = this.createSaveData();
        
        // Get existing saves or create new object
        let saves = this.getAllSaves();
        
        if (!saves) {
            saves = {};
        }
        
        // Add metadata
        saveData.timestamp = Date.now();
        saveData.slotIndex = slotIndex;
        saveData.playTime = this.getPlayTime();
        
        // Store the save
        saves[slotIndex] = saveData;
        
        try {
            localStorage.setItem(this.saveKey, JSON.stringify(saves));
            console.log('Game saved successfully');
            return true;
        } catch (error) {
            console.error('Failed to save game:', error);
            return false;
        }
    }
    
    load(slotIndex = 0) {
        try {
            const saves = this.getAllSaves();
            
            if (!saves || !saves[slotIndex]) {
                console.log('No save found in slot', slotIndex);
                return null;
            }
            
            const saveData = saves[slotIndex];
            this.applySaveData(saveData);
            
            console.log('Game loaded successfully from slot', slotIndex);
            return saveData;
        } catch (error) {
            console.error('Failed to load game:', error);
            return null;
        }
    }
    
    delete(slotIndex = 0) {
        try {
            const saves = this.getAllSaves();
            
            if (saves && saves[slotIndex]) {
                delete saves[slotIndex];
                localStorage.setItem(this.saveKey, JSON.stringify(saves));
                console.log('Save deleted from slot', slotIndex);
                return true;
            }
            
            return false;
        } catch (error) {
            console.error('Failed to delete save:', error);
            return false;
        }
    }
    
    getAllSaves() {
        try {
            const data = localStorage.getItem(this.saveKey);
            return data ? JSON.parse(data) : null;
        } catch (error) {
            console.error('Failed to get saves:', error);
            return null;
        }
    }
    
    hasSave(slotIndex = 0) {
        const saves = this.getAllSaves();
        return saves && saves[slotIndex] !== undefined;
    }
    
    getSaveInfo(slotIndex = 0) {
        const saves = this.getAllSaves();
        
        if (!saves || !saves[slotIndex]) {
            return null;
        }
        
        const saveData = saves[slotIndex];
        
        return {
            timestamp: saveData.timestamp,
            playTime: saveData.playTime,
            missionName: saveData.currentMissionName,
            health: saveData.player.health,
            location: saveData.location
        };
    }
    
    createSaveData() {
        const data = {
            version: '1.0.0',
            player: {
                position: {
                    x: this.game.player.camera.position.x,
                    y: this.game.player.camera.position.y,
                    z: this.game.player.camera.position.z
                },
                health: this.game.player.health,
                stamina: this.game.player.stamina,
                sanity: this.game.player.sanity,
                flashlightBattery: this.game.player.flashlightBattery
            },
            inventory: this.game.inventory.items.map(item => ({
                id: item.id,
                count: item.count
            })),
            currentMission: this.game.missionSystem.currentMissionIndex,
            missions: this.game.missionSystem.save(),
            settings: this.game.settings,
            location: this.getCurrentLocation(),
            currentMissionName: this.game.missionSystem.missions[this.game.missionSystem.currentMissionIndex]?.name || 'Unknown'
        };
        
        return data;
    }
    
    applySaveData(saveData) {
        // Apply player state
        if (saveData.player) {
            const pos = saveData.player.position;
            this.game.player.setPosition(new THREE.Vector3(pos.x, pos.y, pos.z));
            this.game.player.health = saveData.player.health;
            this.game.player.stamina = saveData.player.stamina;
            this.game.player.sanity = saveData.player.sanity;
            this.game.player.flashlightBattery = saveData.player.flashlightBattery || 100;
        }
        
        // Apply inventory
        if (saveData.inventory) {
            this.game.inventory.items = saveData.inventory.map(item => ({
                ...item,
                selected: false
            }));
            this.game.inventory.updateUI();
        }
        
        // Apply mission state
        if (saveData.missions) {
            this.game.missionSystem.load(saveData.missions);
        }
        
        // Apply settings
        if (saveData.settings) {
            this.game.settings = { ...this.game.settings, ...saveData.settings };
        }
        
        // Update UI
        this.game.uiManager.updateHUD();
        this.game.uiManager.updateObjective(this.game.missionSystem.getCurrentObjective());
    }
    
    getCurrentLocation() {
        const playerPos = this.game.player.getPosition();
        
        // Check against known room positions
        if (this.game.world && this.game.world.rooms) {
            for (const room of this.game.world.rooms) {
                const dx = Math.abs(playerPos.x - room.position.x);
                const dz = Math.abs(playerPos.z - room.position.z);
                
                if (dx < room.size / 2 && dz < room.size / 2) {
                    return room.name;
                }
            }
        }
        
        return 'Corridor';
    }
    
    getPlayTime() {
        // This would track actual play time
        // For now, return a placeholder
        return {
            hours: 0,
            minutes: 0,
            seconds: 0
        };
    }
    
    formatTimestamp(timestamp) {
        const date = new Date(timestamp);
        return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
    }
    
    clearAllSaves() {
        try {
            localStorage.removeItem(this.saveKey);
            console.log('All saves cleared');
            return true;
        } catch (error) {
            console.error('Failed to clear saves:', error);
            return false;
        }
    }
}

export { SaveSystem };
