/**
 * StateEngine.js
 * Governs the macro states of the machine and triggers context updates.
 */

window.HMI = window.HMI || {};

class StateEngine {
    constructor() {
        // Automatically hook to Machine Context on boot
        setTimeout(() => {
            window.HMI.Context.update({ MachineStatus: "BOOTING" });
        }, 0);
    }

    transition(newState, payload = {}) {
        const ctx = window.HMI.Context;
        
        // Safety lock
        if (ctx.get("EmergencyStop") && newState !== 'READY' && newState !== 'BOOTING' && newState !== 'EMERGENCY_STOP') {
            return;
        }

        console.log(`[StateEngine] Transition: ${ctx.get("MachineStatus")} -> ${newState}`);
        
        const updates = { MachineStatus: newState, ...payload };
        ctx.update(updates);
        
        window.HMI.Sim.AlarmManager.logEvent(`State changed to ${newState}`);
    }
}

window.HMI.State = new StateEngine();
