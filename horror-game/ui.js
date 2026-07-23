/**
 * ABANDONED - Horror Experience
 * UI Manager
 */

class UIManager {
    constructor(game) {
        this.game = game;
        this.isInventoryOpen = false;
        this.messageQueue = [];
        
        this.setupInventoryUI();
    }
    
    setupInventoryUI() {
        const gridEl = document.getElementById('inventoryGrid');
        if (gridEl) {
            gridEl.innerHTML = '';
            
            // Create inventory slots
            for (let i = 0; i < 20; i++) {
                const slotEl = document.createElement('div');
                slotEl.className = 'inv-slot';
                slotEl.dataset.slotIndex = i;
                
                slotEl.addEventListener('click', () => {
                    this.selectInventorySlot(i);
                });
                
                slotEl.addEventListener('dblclick', () => {
                    this.useInventoryItem(i);
                });
                
                gridEl.appendChild(slotEl);
            }
        }
    }
    
    updateHUD() {
        if (!this.game.player) return;
        
        // Update health bar
        const healthFill = document.getElementById('healthFill');
        if (healthFill) {
            healthFill.style.width = (this.game.player.health / this.game.player.maxHealth * 100) + '%';
        }
        
        // Update stamina bar
        const staminaFill = document.getElementById('staminaFill');
        if (staminaFill) {
            staminaFill.style.width = (this.game.player.stamina / this.game.player.maxStamina * 100) + '%';
        }
        
        // Update sanity bar
        const sanityFill = document.getElementById('sanityFill');
        if (sanityFill) {
            sanityFill.style.width = (this.game.player.sanity / this.game.player.maxSanity * 100) + '%';
        }
        
        // Update inventory preview
        if (this.game.inventory) {
            this.game.inventory.updateUI();
        }
    }
    
    updateObjective(objectiveText) {
        const objectiveEl = document.getElementById('currentObjective');
        if (objectiveEl) {
            objectiveEl.textContent = objectiveText;
        }
    }
    
    toggleInventory() {
        const inventoryScreen = document.getElementById('inventoryScreen');
        
        if (this.isInventoryOpen) {
            this.closeInventory();
        } else {
            this.openInventory();
        }
    }
    
    openInventory() {
        this.isInventoryOpen = true;
        document.getElementById('inventoryScreen').classList.add('active');
        this.updateInventoryGrid();
        this.updateQuestLog();
    }
    
    closeInventory() {
        this.isInventoryOpen = false;
        document.getElementById('inventoryScreen').classList.remove('active');
    }
    
    updateInventoryGrid() {
        const gridEl = document.getElementById('inventoryGrid');
        if (!gridEl || !this.game.inventory) return;
        
        const slots = gridEl.querySelectorAll('.inv-slot');
        
        // Clear all slots first
        slots.forEach(slot => {
            slot.innerHTML = '';
            slot.classList.remove('selected');
        });
        
        // Fill slots with items
        this.game.inventory.items.forEach((item, index) => {
            if (index < slots.length) {
                const definition = this.game.inventory.itemDefinitions[item.id];
                const slot = slots[index];
                
                const iconEl = document.createElement('span');
                iconEl.textContent = definition.icon;
                iconEl.style.fontSize = '2rem';
                slot.appendChild(iconEl);
                
                if (item.count > 1) {
                    const countEl = document.createElement('span');
                    countEl.className = 'item-count';
                    countEl.textContent = item.count;
                    slot.appendChild(countEl);
                }
                
                if (item.selected) {
                    slot.classList.add('selected');
                }
            }
        });
    }
    
    selectInventorySlot(slotIndex) {
        if (!this.game.inventory) return;
        
        this.game.inventory.selectItem(slotIndex);
        this.showItemDetails(slotIndex);
    }
    
    useInventoryItem(slotIndex) {
        if (!this.game.inventory) return;
        
        const used = this.game.inventory.useItem(slotIndex);
        if (used) {
            this.showMessage('Item used');
        }
    }
    
    showItemDetails(slotIndex) {
        const detailsEl = document.getElementById('itemDetails');
        if (!detailsEl) return;
        
        const itemData = this.game.inventory.getItemDetails(slotIndex);
        
        if (itemData) {
            detailsEl.innerHTML = `
                <h3>${itemData.icon} ${itemData.name}</h3>
                <p><strong>Type:</strong> ${itemData.type}</p>
                <p>${itemData.description}</p>
                ${itemData.count > 1 ? `<p><strong>Quantity:</strong> ${itemData.count}</p>` : ''}
            `;
        } else {
            detailsEl.innerHTML = '<p>Select an item to view details</p>';
        }
    }
    
    updateQuestLog() {
        const questListEl = document.getElementById('questList');
        if (!questListEl || !this.game.missionSystem) return;
        
        questListEl.innerHTML = '';
        
        const currentMission = this.game.missionSystem.missions[this.game.missionSystem.currentMissionIndex];
        
        if (currentMission) {
            currentMission.objectives.forEach(obj => {
                const li = document.createElement('li');
                li.textContent = obj.text;
                if (obj.completed) {
                    li.classList.add('completed');
                }
                questListEl.appendChild(li);
            });
        }
    }
    
    showMessage(message, duration = 3000) {
        // Create floating message
        const messageEl = document.createElement('div');
        messageEl.textContent = message;
        messageEl.style.position = 'fixed';
        messageEl.style.top = '20%';
        messageEl.style.left = '50%';
        messageEl.style.transform = 'translateX(-50%)';
        messageEl.style.background = 'rgba(0, 0, 0, 0.8)';
        messageEl.style.color = '#fff';
        messageEl.style.padding = '1rem 2rem';
        messageEl.style.borderRadius = '5px';
        messageEl.style.fontSize = '1.2rem';
        messageEl.style.zIndex = '9999';
        messageEl.style.pointerEvents = 'none';
        messageEl.style.opacity = '0';
        messageEl.style.transition = 'opacity 0.3s ease';
        
        document.body.appendChild(messageEl);
        
        // Fade in
        setTimeout(() => {
            messageEl.style.opacity = '1';
        }, 10);
        
        // Fade out and remove
        setTimeout(() => {
            messageEl.style.opacity = '0';
            setTimeout(() => {
                messageEl.remove();
            }, 300);
        }, duration);
    }
    
    showInteractionPrompt(text, key = 'E') {
        const promptEl = document.getElementById('interactionPrompt');
        const promptText = document.getElementById('promptText');
        
        if (promptEl && promptText) {
            promptText.textContent = text;
            promptEl.querySelector('.key-icon').textContent = key;
            promptEl.classList.add('visible');
        }
    }
    
    hideInteractionPrompt() {
        const promptEl = document.getElementById('interactionPrompt');
        if (promptEl) {
            promptEl.classList.remove('visible');
        }
    }
    
    updateFlashlightStatus(isOn) {
        const statusEl = document.getElementById('flashlightStatus');
        if (statusEl) {
            statusEl.textContent = isOn ? 'ON' : 'OFF';
            statusEl.classList.toggle('off', !isOn);
        }
    }
    
    showDamageIndicator(direction) {
        // Create damage indicator overlay
        const indicator = document.createElement('div');
        indicator.style.position = 'fixed';
        indicator.style.top = '0';
        indicator.style.left = '0';
        indicator.style.width = '100%';
        indicator.style.height = '100%';
        indicator.style.pointerEvents = 'none';
        indicator.style.zIndex = '9997';
        
        // Directional blood splatter effect
        let gradient = 'radial-gradient(ellipse at center, transparent 0%, rgba(255,0,0,0.3) 100%)';
        
        if (direction === 'front') {
            gradient = 'linear-gradient(to bottom, rgba(255,0,0,0.4) 0%, transparent 50%)';
        } else if (direction === 'left') {
            gradient = 'linear-gradient(to right, rgba(255,0,0,0.4) 0%, transparent 50%)';
        } else if (direction === 'right') {
            gradient = 'linear-gradient(to left, rgba(255,0,0,0.4) 0%, transparent 50%)';
        }
        
        indicator.style.background = gradient;
        indicator.style.transition = 'opacity 0.5s ease-out';
        
        document.body.appendChild(indicator);
        
        setTimeout(() => {
            indicator.style.opacity = '0';
            setTimeout(() => {
                indicator.remove();
            }, 500);
        }, 100);
    }
    
    showLowHealthWarning() {
        const warningEl = document.createElement('div');
        warningEl.textContent = '⚠ LOW HEALTH ⚠';
        warningEl.style.position = 'fixed';
        warningEl.style.bottom = '150px';
        warningEl.style.left = '50%';
        warningEl.style.transform = 'translateX(-50%)';
        warningEl.style.color = '#ff4444';
        warningEl.style.fontSize = '1.5rem';
        warningEl.style.fontWeight = 'bold';
        warningEl.style.textShadow = '0 0 10px red';
        warningEl.style.zIndex = '9996';
        warningEl.style.animation = 'pulse 0.5s infinite';
        warningEl.style.pointerEvents = 'none';
        
        document.body.appendChild(warningEl);
        
        setTimeout(() => {
            warningEl.remove();
        }, 2000);
    }
    
    addAchievement(name, description) {
        const achievementEl = document.createElement('div');
        achievementEl.innerHTML = `
            <h4>🏆 Achievement Unlocked!</h4>
            <h3>${name}</h3>
            <p>${description}</p>
        `;
        achievementEl.style.position = 'fixed';
        achievementEl.style.bottom = '20px';
        achievementEl.style.right = '20px';
        achievementEl.style.background = 'linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)';
        achievementEl.style.color = '#fff';
        achievementEl.style.padding = '1.5rem';
        achievementEl.style.borderRadius = '10px';
        achievementEl.style.border = '2px solid #ffd700';
        achievementEl.style.zIndex = '9999';
        achievementEl.style.minWidth = '300px';
        achievementEl.style.transform = 'translateX(400px)';
        achievementEl.style.transition = 'transform 0.5s ease';
        
        document.body.appendChild(achievementEl);
        
        setTimeout(() => {
            achievementEl.style.transform = 'translateX(0)';
        }, 100);
        
        setTimeout(() => {
            achievementEl.style.transform = 'translateX(400px)';
            setTimeout(() => {
                achievementEl.remove();
            }, 500);
        }, 4000);
    }
}

export { UIManager };
