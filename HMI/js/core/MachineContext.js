/**
 * MachineContext.js
 * Central Machine State Tree.
 * Includes future Delta PLC tag mappings for implementation reference.
 */

window.HMI = window.HMI || {};

class MachineContext {
    constructor() {
        this.listeners = [];
        this.state = {
            /* PLC: M100 */ MachineStatus: "BOOTING",
            /* PLC: M101 */ MachineMode: "Auto", // Auto, Manual
            /* PLC: D100 */ CurrentRecipe: "None",
            
            // Axis Positions
            /* PLC: D200 */ Z_Position: 0.0,
            /* PLC: D201 */ Rotary_Position: 0.0,
            /* PLC: D202 */ Tilt_Position: 0.0,
            
            // Inspection Status
            /* PLC: M120 */ InspectionRunning: false,
            /* PLC: D120 */ InspectionProgress: 0,
            /* PLC: D121 */ CurrentPoint: 0,
            /* PLC: D122 */ TotalPoints: 0,
            /* PLC: D123 */ ImagesCaptured: 0,
            /* PLC: D124 */ DefectCount: 0,
            /* PLC: D125 */ InspectionResult: "Pending", // Pass/Fail string for UI, D125 int in PLC
            /* PLC: D126 */ LastInspectionTime: 0.0,
            
            // Subsystems
            /* PLC: M200 */ CameraStatus: "Online",
            /* PLC: M201 */ VisionStatus: "Ready",
            /* PLC: M202 */ DockerStatus: "Running",
            /* PLC: M203 */ PLCStatus: "Connected",
            /* PLC: M204 */ ServoStatus: "OK",
            
            // Safety
            /* PLC: X10  */ DoorStatus: "Closed",
            /* PLC: X0   */ EmergencyStop: false,
            
            // Replay Mode
            /* HMI Internal */ ReplayModeActive: false,
            
            // Current User
            /* HMI Internal */ CurrentUser: "OPERATOR"
        };
    }

    subscribe(callback) {
        this.listeners.push(callback);
        // Call immediately with current state
        callback(this.state);
    }

    update(updates) {
        let changed = false;
        for (let key in updates) {
            if (this.state[key] !== updates[key]) {
                this.state[key] = updates[key];
                changed = true;
            }
        }
        if (changed) {
            this.notify();
        }
    }

    notify() {
        this.listeners.forEach(cb => cb(this.state));
    }

    get(key) {
        return this.state[key];
    }
}

window.HMI.Context = new MachineContext();
