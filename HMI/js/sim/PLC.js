/**
 * PLC.js
 * Simulated Delta PLC. Drives axis motion and I/O handling.
 */

window.HMI = window.HMI || {};
window.HMI.Sim = window.HMI.Sim || {};

class PLCSimulator {
    constructor() {
        this.targets = { Z: 0.0, Rotary: 0.0, Tilt: 0.0 };
        this.inPositionCallbacks = [];
        
        // Motion loop uses a fast update rate, but actual movement size depends on dT and Config speeds
        this.lastTime = performance.now();
        this.motionLoop = requestAnimationFrame((t) => this.updateMotion(t));
    }

    homeMachine(onComplete) {
        this.targets.Z = 0.0;
        this.targets.Rotary = 0.0;
        this.targets.Tilt = 0.0;
        this.inPositionCallbacks.push(onComplete);
    }

    moveTo(z, r, t, onInPosition) {
        this.targets.Z = z;
        this.targets.Rotary = r;
        this.targets.Tilt = t;
        if (onInPosition) {
            this.inPositionCallbacks.push(onInPosition);
        }
    }
    
    stopMotion() {
        const ctx = window.HMI.Context;
        this.targets.Z = ctx.get('Z_Position');
        this.targets.Rotary = ctx.get('Rotary_Position');
        this.targets.Tilt = ctx.get('Tilt_Position');
    }

    updateMotion(timestamp) {
        const dT = (timestamp - this.lastTime) / 1000.0; // Seconds
        this.lastTime = timestamp;

        const ctx = window.HMI.Context;

        if (!ctx.get('EmergencyStop') && ctx.get('DoorStatus') === 'Closed' && ctx.get('ServoStatus') === 'OK') {
            const zDone = this.stepAxis('Z_Position', 'Z', window.HMI.Config.getAdjustedSpeed(window.HMI.Config.Speeds.Z_Axis), dT);
            const rDone = this.stepAxis('Rotary_Position', 'Rotary', window.HMI.Config.getAdjustedSpeed(window.HMI.Config.Speeds.Rotary), dT);
            const tDone = this.stepAxis('Tilt_Position', 'Tilt', window.HMI.Config.getAdjustedSpeed(window.HMI.Config.Speeds.Tilt), dT);

            if (zDone && rDone && tDone && this.inPositionCallbacks.length > 0) {
                const cbs = this.inPositionCallbacks;
                this.inPositionCallbacks = [];
                cbs.forEach(cb => cb());
            }
        }

        this.motionLoop = requestAnimationFrame((t) => this.updateMotion(t));
    }

    stepAxis(tagKey, targetKey, speedPerSec, dT) {
        const ctx = window.HMI.Context;
        const current = ctx.get(tagKey);
        const target = this.targets[targetKey];
        const delta = target - current;
        const maxStep = speedPerSec * dT;

        if (Math.abs(delta) <= maxStep) {
            ctx.update({ [tagKey]: target });
            return true;
        } else {
            ctx.update({ [tagKey]: current + Math.sign(delta) * maxStep });
            return false;
        }
    }

    // Manual Simulation Triggers for the hidden panel
    triggerEstop() {
        window.HMI.Context.update({ EmergencyStop: true, ServoStatus: "Fault", InspectionRunning: false });
        this.stopMotion();
        window.HMI.Sim.AlarmManager.addAlarm("EMERGENCY STOP ACTIVATED");
        window.HMI.State.transition("EMERGENCY_STOP");
    }

    resetEstop() {
        window.HMI.Context.update({ EmergencyStop: false, ServoStatus: "OK" });
        window.HMI.Sim.AlarmManager.clearAlarm("EMERGENCY STOP ACTIVATED");
        window.HMI.State.transition("READY");
    }
    
    toggleDoor() {
        const ctx = window.HMI.Context;
        if (ctx.get("DoorStatus") === "Closed") {
            ctx.update({ DoorStatus: "Open" });
            window.HMI.Sim.AlarmManager.addAlarm("Safety Door Open");
            this.stopMotion();
            
            const state = ctx.get("MachineStatus");
            if (state === "INSPECTION_SIDE_A" || state === "INSPECTION_SIDE_B" || state === "AUTO_HOMING") {
                window.HMI.State.transition("DOOR_OPEN");
            }
        } else {
            ctx.update({ DoorStatus: "Closed" });
            window.HMI.Sim.AlarmManager.clearAlarm("Safety Door Open");
        }
    }
}

window.HMI.Sim.PLC = new PLCSimulator();
