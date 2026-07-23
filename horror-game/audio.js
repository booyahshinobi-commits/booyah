/**
 * ABANDONED - Horror Experience
 * Audio Manager
 * 
 * Handles 3D positional audio, ambient sounds, music, and SFX.
 */

class AudioManager {
    constructor(settings) {
        this.settings = settings;
        this.listener = null;
        this.sounds = {};
        this.ambientSounds = {};
        this.musicTracks = {};
        this.audioContext = null;
        this.masterGain = null;
        this.musicGain = null;
        this.sfxGain = null;
        
        this.initializeAudio();
    }
    
    initializeAudio() {
        try {
            // Create audio context
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            
            // Create master gain node
            this.masterGain = this.audioContext.createGain();
            this.masterGain.connect(this.audioContext.destination);
            this.updateVolume('master', this.settings.masterVolume / 100);
            
            // Create separate gains for music and SFX
            this.musicGain = this.audioContext.createGain();
            this.musicGain.connect(this.masterGain);
            this.updateVolume('music', this.settings.musicVolume / 100);
            
            this.sfxGain = this.audioContext.createGain();
            this.sfxGain.connect(this.masterGain);
            this.updateVolume('sfx', this.settings.sfxVolume / 100);
            
            // Create listener for 3D audio
            this.listener = this.audioContext.listener;
            
        } catch (error) {
            console.warn('Web Audio API not fully supported:', error);
        }
    }
    
    createSound(name, url, is3D = false) {
        if (!this.audioContext) return null;
        
        const sound = {
            name: name,
            url: url,
            is3D: is3D,
            buffer: null,
            loaded: false
        };
        
        // Load audio file
        fetch(url)
            .then(response => response.arrayBuffer())
            .then(arrayBuffer => this.audioContext.decodeAudioData(arrayBuffer))
            .then(audioBuffer => {
                sound.buffer = audioBuffer;
                sound.loaded = true;
            })
            .catch(error => {
                console.error('Failed to load sound:', name, error);
            });
        
        this.sounds[name] = sound;
        return sound;
    }
    
    playSFX(soundName, position = null, volume = 1.0) {
        if (!this.audioContext || !this.sounds[soundName] || !this.sounds[soundName].loaded) {
            return;
        }
        
        const sound = this.sounds[soundName];
        const source = this.audioContext.createBufferSource();
        source.buffer = sound.buffer;
        
        // Create gain node for volume control
        const gainNode = this.audioContext.createGain();
        gainNode.gain.value = volume;
        
        if (sound.is3D && position) {
            // Create panner for 3D positioning
            const panner = this.audioContext.createPanner();
            panner.panningModel = 'HRTF';
            panner.distanceModel = 'inverse';
            panner.positionX.value = position.x;
            panner.positionY.value = position.y;
            panner.positionZ.value = position.z;
            
            source.connect(panner);
            panner.connect(this.sfxGain);
        } else {
            source.connect(gainNode);
            gainNode.connect(this.sfxGain);
        }
        
        source.start(0);
        
        // Cleanup after playback
        source.onended = () => {
            source.disconnect();
            gainNode.disconnect();
        };
    }
    
    playAmbient(soundName, loop = true, volume = 0.5) {
        if (!this.audioContext || !this.sounds[soundName] || !this.sounds[soundName].loaded) {
            return null;
        }
        
        // Stop existing ambient sound with same name
        if (this.ambientSounds[soundName]) {
            this.stopAmbient(soundName);
        }
        
        const sound = this.sounds[soundName];
        const source = this.audioContext.createBufferSource();
        source.buffer = sound.buffer;
        source.loop = loop;
        
        const gainNode = this.audioContext.createGain();
        gainNode.gain.value = volume;
        
        source.connect(gainNode);
        gainNode.connect(this.masterGain);
        
        source.start(0);
        
        this.ambientSounds[soundName] = { source, gainNode };
        
        return this.ambientSounds[soundName];
    }
    
    stopAmbient(soundName) {
        if (this.ambientSounds[soundName]) {
            const ambient = this.ambientSounds[soundName];
            ambient.source.stop();
            ambient.source.disconnect();
            ambient.gainNode.disconnect();
            delete this.ambientSounds[soundName];
        }
    }
    
    stopAllAmbient() {
        Object.keys(this.ambientSounds).forEach(name => {
            this.stopAmbient(name);
        });
    }
    
    playMusic(trackName, loop = true, volume = 0.6) {
        if (!this.audioContext || !this.musicTracks[trackName] || !this.musicTracks[trackName].loaded) {
            return;
        }
        
        // Stop current music
        this.stopMusic();
        
        const track = this.musicTracks[trackName];
        const source = this.audioContext.createBufferSource();
        source.buffer = track.buffer;
        source.loop = loop;
        
        const gainNode = this.audioContext.createGain();
        gainNode.gain.value = volume;
        
        source.connect(gainNode);
        gainNode.connect(this.musicGain);
        
        source.start(0);
        
        this.currentMusic = { source, gainNode, trackName };
    }
    
    stopMusic() {
        if (this.currentMusic) {
            this.currentMusic.source.stop();
            this.currentMusic.source.disconnect();
            this.currentMusic.gainNode.disconnect();
            this.currentMusic = null;
        }
    }
    
    fadeMusic(targetVolume, duration = 2.0) {
        if (!this.currentMusic) return;
        
        const currentTime = this.audioContext.currentTime;
        this.currentMusic.gainNode.gain.linearRampToValueAtTime(
            targetVolume,
            currentTime + duration
        );
    }
    
    updateListenerPosition(position) {
        if (!this.listener) return;
        
        // Update listener position for 3D audio
        if (this.listener.positionX) {
            this.listener.positionX.value = position.x;
            this.listener.positionY.value = position.y;
            this.listener.positionZ.value = position.z;
        } else {
            // Fallback for older browsers
            this.listener.setPosition(position.x, position.y, position.z);
        }
    }
    
    updateVolume(type, value) {
        value = Math.max(0, Math.min(1, value));
        
        switch (type) {
            case 'master':
                if (this.masterGain) {
                    this.masterGain.gain.value = value;
                }
                break;
            case 'music':
                if (this.musicGain) {
                    this.musicGain.gain.value = value;
                }
                break;
            case 'sfx':
                if (this.sfxGain) {
                    this.sfxGain.gain.value = value;
                }
                break;
        }
    }
    
    stopAll() {
        this.stopAllAmbient();
        this.stopMusic();
    }
    
    // Predefined sound definitions (would be actual audio files in production)
    loadPredefinedSounds() {
        // In production, these would be actual URLs to audio files
        // For now, we'll create synthetic sounds
        
        // Footstep sounds
        this.createSyntheticSound('footstep_hard', 200, 'square');
        this.createSyntheticSound('footstep_soft', 150, 'sine');
        
        // Door sounds
        this.createSyntheticSound('door_open', 300, 'sawtooth');
        this.createSyntheticSound('door_close', 400, 'square');
        this.createSyntheticSound('door_creak', 500, 'triangle');
        
        // Ambient sounds
        this.createSyntheticSound('hospital_ambience', 100, 'sine', true);
        this.createSyntheticSound('wind', 80, 'sine', true);
        this.createSyntheticSound('distant_scream', 600, 'sawtooth');
        
        // Monster sounds
        this.createSyntheticSound('monster_growl', 150, 'sawtooth');
        this.createSyntheticSound('monster_breath', 100, 'sine', true);
        this.createSyntheticSound('monster_footstep', 180, 'square');
        
        // Jumpscare sounds
        this.createSyntheticSound('jumpscare_hit', 800, 'sawtooth');
        this.createSyntheticSound('glass_break', 1000, 'square');
        
        // UI sounds
        this.createSyntheticSound('ui_click', 800, 'sine');
        this.createSyntheticSound('ui_hover', 600, 'sine');
        
        // Event sounds
        this.createSyntheticSound('heartbeat', 120, 'sine');
        this.createSyntheticSound('thunder', 200, 'sawtooth');
        this.createSyntheticSound('radio_static', 500, 'sawtooth', true);
        this.createSyntheticSound('whisper', 400, 'sine');
        this.createSyntheticSound('death', 100, 'sawtooth');
        this.createSyntheticSound('mission_complete', 600, 'sine');
    }
    
    createSyntheticSound(name, frequency, type, isLooping = false) {
        if (!this.audioContext) return;
        
        // Create a short synthetic sound
        const duration = isLooping ? 2.0 : 0.3;
        const sampleRate = this.audioContext.sampleRate;
        const length = sampleRate * duration;
        const buffer = this.audioContext.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        
        for (let i = 0; i < length; i++) {
            const t = i / sampleRate;
            
            // Create different waveforms
            let sample = 0;
            
            switch (type) {
                case 'sine':
                    sample = Math.sin(2 * Math.PI * frequency * t);
                    break;
                case 'square':
                    sample = Math.sign(Math.sin(2 * Math.PI * frequency * t));
                    break;
                case 'sawtooth':
                    sample = 2 * ((t * frequency) % 1) - 1;
                    break;
                case 'triangle':
                    sample = 4 * Math.abs((t * frequency) % 1 - 0.5) - 1;
                    break;
            }
            
            // Apply envelope
            const attack = 0.01;
            const decay = 0.1;
            const envelope = Math.exp(-t * (isLooping ? 0.5 : 5));
            
            data[i] = sample * envelope * 0.3;
        }
        
        this.sounds[name] = {
            name: name,
            buffer: buffer,
            loaded: true,
            is3D: false
        };
    }
}

export { AudioManager };
