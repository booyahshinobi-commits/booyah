/**
 * ABANDONED - Horror Experience
 * Mission System
 */

class MissionSystem {
    constructor(game) {
        this.game = game;
        this.missions = [];
        this.currentMissionIndex = -1;
        this.completedMissions = [];
        
        // Define all missions
        this.defineMissions();
    }
    
    defineMissions() {
        this.missions = [
            {
                id: 0,
                name: 'Wake Up',
                description: 'You wake up in an abandoned hospital. Find a way out.',
                objectives: [
                    { id: 'wake_up', text: 'Wake up and look around', completed: false },
                    { id: 'find_flashlight', text: 'Find a flashlight', completed: false },
                    { id: 'exit_room', text: 'Exit the starting room', completed: false }
                ],
                rewards: ['flashlight'],
                completed: false
            },
            {
                id: 1,
                name: 'Restore Power',
                description: 'The hospital is dark. Restore electricity to proceed.',
                objectives: [
                    { id: 'find_fuse', text: 'Find an electrical fuse', completed: false },
                    { id: 'reach_generator', text: 'Reach the generator room', completed: false },
                    { id: 'install_fuse', text: 'Install the fuse in the generator', completed: false },
                    { id: 'activate_generator', text: 'Activate the generator', completed: false }
                ],
                rewards: ['medkit'],
                completed: false
            },
            {
                id: 2,
                name: 'Access Laboratory',
                description: 'Gain access to the restricted laboratory area.',
                objectives: [
                    { id: 'find_blue_keycard', text: 'Find the blue keycard', completed: false },
                    { id: 'unlock_lab_door', text: 'Unlock the laboratory door', completed: false },
                    { id: 'enter_lab', text: 'Enter the laboratory', completed: false }
                ],
                rewards: [],
                completed: false
            },
            {
                id: 3,
                name: 'Chemical Mixture',
                description: 'Create a chemical mixture to neutralize toxic gas.',
                objectives: [
                    { id: 'find_chemical_a', text: 'Find Chemical A (blue)', completed: false },
                    { id: 'find_chemical_b', text: 'Find Chemical B (red)', completed: false },
                    { id: 'mix_chemicals', text: 'Mix the chemicals at the station', completed: false }
                ],
                rewards: ['pills'],
                completed: false
            },
            {
                id: 4,
                name: 'The Ritual',
                description: 'Uncover the dark ritual performed in the chapel.',
                objectives: [
                    { id: 'find_ritual_book', text: 'Find the ritual book', completed: false },
                    { id: 'solve_mirror_puzzle', text: 'Solve the mirror puzzle', completed: false },
                    { id: 'complete_ritual', text: 'Complete the ritual', completed: false }
                ],
                rewards: ['keycard_red'],
                completed: false
            },
            {
                id: 5,
                name: 'Into the Depths',
                description: 'Descend into the underground tunnels.',
                objectives: [
                    { id: 'find_valve_handle', text: 'Find the valve handle', completed: false },
                    { id: 'open_steam_door', text: 'Open the steam-locked door', completed: false },
                    { id: 'enter_tunnels', text: 'Enter the underground tunnels', completed: false },
                    { id: 'escape_creature', text: 'Escape the tunnel creature', completed: false }
                ],
                rewards: ['crowbar'],
                completed: false
            },
            {
                id: 6,
                name: 'Final Confrontation',
                description: 'Face the source of the horror.',
                objectives: [
                    { id: 'reach_roof', text: 'Reach the roof', completed: false },
                    { id: 'confront_entity', text: 'Confront the entity', completed: false },
                    { id: 'choose_fate', text: 'Make your choice', completed: false }
                ],
                rewards: [],
                completed: false,
                finalMission: true
            }
        ];
    }
    
    startMission(missionIndex) {
        if (missionIndex < 0 || missionIndex >= this.missions.length) return;
        
        this.currentMissionIndex = missionIndex;
        const mission = this.missions[missionIndex];
        
        // Update UI
        if (this.game.uiManager) {
            this.game.uiManager.updateObjective(this.getCurrentObjective());
        }
        
        // Trigger mission start event
        console.log('Starting mission:', mission.name);
    }
    
    completeObjective(objectiveId) {
        if (this.currentMissionIndex === -1) return;
        
        const mission = this.missions[this.currentMissionIndex];
        const objective = mission.objectives.find(obj => obj.id === objectiveId);
        
        if (objective && !objective.completed) {
            objective.completed = true;
            
            // Check if all objectives are complete
            const allComplete = mission.objectives.every(obj => obj.completed);
            
            if (allComplete) {
                this.completeMission();
            } else {
                // Update to next objective
                if (this.game.uiManager) {
                    this.game.uiManager.updateObjective(this.getCurrentObjective());
                }
            }
        }
    }
    
    completeMission() {
        if (this.currentMissionIndex === -1) return;
        
        const mission = this.missions[this.currentMissionIndex];
        mission.completed = true;
        this.completedMissions.push(mission.id);
        
        // Give rewards
        mission.rewards.forEach(itemId => {
            if (this.game.inventory) {
                this.game.inventory.addItem(itemId);
            }
        });
        
        // Show mission complete screen
        if (this.game.uiManager) {
            this.game.uiManager.showMessage('Mission Complete: ' + mission.name);
        }
        
        // If not final mission, start next one
        if (!mission.finalMission && this.currentMissionIndex < this.missions.length - 1) {
            setTimeout(() => {
                this.startMission(this.currentMissionIndex + 1);
            }, 2000);
        } else if (mission.finalMission) {
            // Game complete
            setTimeout(() => {
                if (this.game.uiManager) {
                    this.game.uiManager.showMessage('Congratulations! You survived...');
                }
            }, 2000);
        }
    }
    
    getCurrentObjective() {
        if (this.currentMissionIndex === -1) return 'No active mission';
        
        const mission = this.missions[this.currentMissionIndex];
        const incompleteObjective = mission.objectives.find(obj => !obj.completed);
        
        if (incompleteObjective) {
            return incompleteObjective.text;
        }
        
        return 'Complete the mission';
    }
    
    getMissionProgress() {
        if (this.currentMissionIndex === -1) return { current: 0, total: 0 };
        
        const mission = this.missions[this.currentMissionIndex];
        const completed = mission.objectives.filter(obj => obj.completed).length;
        
        return {
            current: completed,
            total: mission.objectives.length
        };
    }
    
    hasCompletedMission(missionId) {
        return this.completedMissions.includes(missionId);
    }
    
    save() {
        return {
            currentMissionIndex: this.currentMissionIndex,
            completedMissions: [...this.completedMissions],
            missions: this.missions.map(m => ({
                id: m.id,
                completed: m.completed,
                objectives: m.objectives.map(o => ({
                    id: o.id,
                    completed: o.completed
                }))
            }))
        };
    }
    
    load(data) {
        this.currentMissionIndex = data.currentMissionIndex;
        this.completedMissions = [...data.completedMissions];
        
        // Restore mission states
        data.missions.forEach(savedMission => {
            const mission = this.missions.find(m => m.id === savedMission.id);
            if (mission) {
                mission.completed = savedMission.completed;
                savedMission.objectives.forEach(savedObj => {
                    const objective = mission.objectives.find(o => o.id === savedObj.id);
                    if (objective) {
                        objective.completed = savedObj.completed;
                    }
                });
            }
        });
    }
}

export { MissionSystem };
