/**
 * HardwareInterface.js
 * Hardware abstraction layer.
 * The UI and State Engine call these methods. This layer decides whether to forward
 * the commands to the JS Simulators or (in the future) real Delta PLC/Vision PCs.
 */

window.HMI = window.HMI || {};

class HardwareInterface {
    constructor() {
        // By default, we use the local JS simulators
        this.useSimulators = true;
    }

    // Motion Commands
    homeMachine(onComplete) {
        if (this.useSimulators) {
            window.HMI.Sim.PLC.homeMachine(onComplete);
        } else {
            // Future: Send M100 command via WebSocket to Delta PLC
        }
    }

    moveTo(z, r, t, onInPosition) {
        if (this.useSimulators) {
            window.HMI.Sim.PLC.moveTo(z, r, t, onInPosition);
        } else {
            // Future: Write D200, D201, D202 and set M101 Trigger
        }
    }
    
    stopMotion() {
        if (this.useSimulators) {
            window.HMI.Sim.PLC.stopMotion();
        }
    }

    // Vision Commands
    triggerCamera(onAck) {
        if (this.useSimulators) {
            window.HMI.Sim.Vision.triggerCamera(onAck);
        }
    }

    processImages(onComplete) {
        if (this.useSimulators) {
            window.HMI.Sim.Vision.processImages(onComplete);
        }
    }

    // Safety Commands
    resetEstop() {
        if (this.useSimulators) {
            window.HMI.Sim.PLC.resetEstop();
        }
    }
}

window.HMI.Hardware = new HardwareInterface();
