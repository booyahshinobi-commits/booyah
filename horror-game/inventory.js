/**
 * ABANDONED - Horror Experience
 * Inventory System
 */

class Inventory {
    constructor(game) {
        this.game = game;
        this.items = [];
        this.maxSlots = 20;
        this.selectedSlot = -1;
        
        // Item definitions
        this.itemDefinitions = {
            'flashlight': { name: 'Flashlight', icon: '🔦', type: 'tool', description: 'A working flashlight. Press F to toggle.' },
            'keycard_blue': { name: 'Blue Keycard', icon: '🔑', type: 'key', description: 'Opens blue-locked doors.' },
            'keycard_red': { name: 'Red Keycard', icon: '🔴', type: 'key', description: 'Opens red-locked doors.' },
            'keycard_gold': { name: 'Gold Keycard', icon: '⭐', type: 'key', description: 'Master keycard.' },
            'medkit': { name: 'Medkit', icon: '💊', type: 'consumable', description: 'Restores 50 health.', effect: { health: 50 } },
            'pills': { name: 'Pills', icon: '💉', type: 'consumable', description: 'Restores sanity.', effect: { sanity: 30 } },
            'battery': { name: 'Battery', icon: '🔋', type: 'consumable', description: 'Recharges flashlight.' },
            'note': { name: 'Note', icon: '📝', type: 'document', description: 'A handwritten note.' },
            'file': { name: 'File', icon: '📁', type: 'document', description: 'Medical file.' },
            'photo': { name: 'Photo', icon: '📷', type: 'document', description: 'An old photograph.' },
            'fuse': { name: 'Fuse', icon: '⚡', type: 'quest', description: 'Electrical fuse.' },
            'valve_handle': { name: 'Valve Handle', icon: '🔧', type: 'quest', description: 'Used to control steam valves.' },
            'chemical_a': { name: 'Chemical A', icon: '🧪', type: 'quest', description: 'Blue chemical solution.' },
            'chemical_b': { name: 'Chemical B', icon: '🧪', type: 'quest', description: 'Red chemical solution.' },
            'ritual_book': { name: 'Ritual Book', icon: '📖', type: 'quest', description: 'Contains dark rituals.' },
            'crowbar': { name: 'Crowbar', icon: '🔨', type: 'tool', description: 'Can pry open certain objects.' }
        };
    }
    
    addItem(itemId, count = 1) {
        if (!this.itemDefinitions[itemId]) {
            console.error('Unknown item:', itemId);
            return false;
        }
        
        // Check if stackable item already exists
        const definition = this.itemDefinitions[itemId];
        if (definition.type === 'consumable' || definition.type === 'quest') {
            const existingItem = this.items.find(item => item.id === itemId);
            if (existingItem) {
                existingItem.count += count;
                this.updateUI();
                return true;
            }
        }
        
        // Add new item
        if (this.items.length >= this.maxSlots) {
            return false; // Inventory full
        }
        
        this.items.push({
            id: itemId,
            count: count,
            selected: false
        });
        
        this.updateUI();
        return true;
    }
    
    removeItem(itemId, count = 1) {
        const index = this.items.findIndex(item => item.id === itemId);
        
        if (index === -1) return false;
        
        const item = this.items[index];
        item.count -= count;
        
        if (item.count <= 0) {
            this.items.splice(index, 1);
        }
        
        this.updateUI();
        return true;
    }
    
    hasItem(itemId) {
        return this.items.some(item => item.id === itemId);
    }
    
    getItemCount(itemId) {
        const item = this.items.find(i => i.id === itemId);
        return item ? item.count : 0;
    }
    
    useItem(slotIndex) {
        if (slotIndex < 0 || slotIndex >= this.items.length) return;
        
        const item = this.items[slotIndex];
        const definition = this.itemDefinitions[item.id];
        
        if (definition.type === 'consumable') {
            // Apply effects
            if (definition.effect) {
                if (definition.effect.health && this.game.player) {
                    this.game.player.health = Math.min(
                        this.game.player.maxHealth,
                        this.game.player.health + definition.effect.health
                    );
                }
                if (definition.effect.sanity && this.game.player) {
                    this.game.player.sanity = Math.min(
                        this.game.player.maxSanity,
                        this.game.player.sanity + definition.effect.sanity
                    );
                }
            }
            
            this.removeItem(item.id, 1);
            return true;
        } else if (definition.type === 'tool') {
            // Tool usage handled elsewhere
            return true;
        }
        
        return false;
    }
    
    useQuickSlot(slotNumber) {
        if (slotNumber >= 0 && slotNumber < Math.min(5, this.items.length)) {
            this.useItem(slotNumber);
        }
    }
    
    selectItem(slotIndex) {
        this.items.forEach((item, index) => {
            item.selected = (index === slotIndex);
        });
        this.selectedSlot = slotIndex;
        this.updateUI();
    }
    
    updateUI() {
        if (!this.game.uiManager) return;
        
        // Update inventory preview in HUD
        const previewEl = document.getElementById('inventoryPreview');
        if (previewEl) {
            previewEl.innerHTML = '';
            
            for (let i = 0; i < Math.min(5, this.items.length); i++) {
                const item = this.items[i];
                const definition = this.itemDefinitions[item.id];
                
                const slotEl = document.createElement('div');
                slotEl.className = 'inventory-slot';
                slotEl.textContent = definition.icon;
                
                if (item.count > 1) {
                    const countEl = document.createElement('span');
                    countEl.className = 'item-count';
                    countEl.textContent = item.count;
                    slotEl.appendChild(countEl);
                }
                
                previewEl.appendChild(slotEl);
            }
        }
        
        // Update full inventory grid if open
        this.game.uiManager.updateInventoryGrid();
    }
    
    getItemDetails(slotIndex) {
        if (slotIndex < 0 || slotIndex >= this.items.length) {
            return null;
        }
        
        const item = this.items[slotIndex];
        const definition = this.itemDefinitions[item.id];
        
        return {
            name: definition.name,
            description: definition.description,
            type: definition.type,
            icon: definition.icon,
            count: item.count
        };
    }
}

export { Inventory };
