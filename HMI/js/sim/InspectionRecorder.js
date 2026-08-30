/**
 * InspectionRecorder.js
 * Captures machine state continuously during an inspection for later playback.
 */

window.HMI = window.HMI || {};
window.HMI.Sim = window.HMI.Sim || {};

class InspectionRecorder {
    constructor() {
        this.recording = false;
        this.frames = [];
        this.startTime = 0;
        this.recordInterval = null;
        
        // Playback
        this.playing = false;
        this.playIndex = 0;
        this.playInterval = null;
        this.savedSession = null;
    }

    startRecording() {
        this.frames = [];
        this.recording = true;
        this.startTime = performance.now();
        
        // Record at 20Hz (same as motion loop update rate theoretically, or just 50ms)
        this.recordInterval = setInterval(() => {
            const ctx = window.HMI.Context;
            this.frames.push({
                timeOffset: performance.now() - this.startTime,
                state: JSON.parse(JSON.stringify(ctx.state))
            });
        }, 50);
    }

    stopRecording() {
        if (!this.recording) return;
        this.recording = false;
        clearInterval(this.recordInterval);
        if (this.frames.length > 0) {
            this.savedSession = [...this.frames]; // Save latest inspection
        }
    }

    startPlayback() {
        if (!this.savedSession || this.savedSession.length === 0) {
            window.HMI.UI.PopupManager.showInfo("ERROR", "No inspection recorded to playback.", 3000);
            return;
        }

        window.HMI.Context.update({ ReplayModeActive: true });
        
        this.playing = true;
        this.playIndex = 0;
        const speedMult = window.HMI.Config.SimulationSpeedMultiplier;
        
        if (speedMult > 100) {
            // Instant playback
            const finalFrame = this.savedSession[this.savedSession.length - 1];
            window.HMI.Context.update(finalFrame.state);
            this.stopPlayback();
            return;
        }

        let playbackStartTime = performance.now();
        
        this.playInterval = requestAnimationFrame((t) => this.playbackLoop(t, playbackStartTime, speedMult));
    }

    playbackLoop(timestamp, startTime, speedMult) {
        if (!this.playing) return;

        const elapsed = (timestamp - startTime) * speedMult;
        
        // Find frame
        while (this.playIndex < this.savedSession.length && this.savedSession[this.playIndex].timeOffset <= elapsed) {
            this.playIndex++;
        }

        if (this.playIndex >= this.savedSession.length) {
            // Reached end
            const finalFrame = this.savedSession[this.savedSession.length - 1];
            window.HMI.Context.update(finalFrame.state);
            this.stopPlayback();
            return;
        }

        const currentFrame = this.savedSession[this.playIndex > 0 ? this.playIndex - 1 : 0];
        
        // Override state entirely, but preserve ReplayModeActive flag
        const overrideState = { ...currentFrame.state, ReplayModeActive: true };
        window.HMI.Context.update(overrideState);

        this.playInterval = requestAnimationFrame((t) => this.playbackLoop(t, startTime, speedMult));
    }

    stopPlayback() {
        this.playing = false;
        cancelAnimationFrame(this.playInterval);
        window.HMI.Context.update({ ReplayModeActive: false });
    }
}

window.HMI.Sim.Recorder = new InspectionRecorder();
