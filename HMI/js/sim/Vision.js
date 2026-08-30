/**
 * Vision.js
 * Simulated Vision PC.
 */

window.HMI = window.HMI || {};
window.HMI.Sim = window.HMI.Sim || {};

class VisionSimulator {
    triggerCamera(onAck) {
        const ctx = window.HMI.Context;
        const delay = window.HMI.Config.getAdjustedDelay(window.HMI.Config.Delays.CameraCapture);
        
        setTimeout(() => {
            ctx.update({ ImagesCaptured: ctx.get('ImagesCaptured') + 1 });
            if (onAck) onAck();
        }, delay);
    }

    processImages(onComplete) {
        const ctx = window.HMI.Context;
        ctx.update({ VisionStatus: "Processing" });
        window.HMI.Sim.AlarmManager.logEvent(`Vision Inference Started`);

        const delay = window.HMI.Config.getAdjustedDelay(window.HMI.Config.Delays.VisionProcessing);
        
        setTimeout(() => {
            const isPass = Math.random() > 0.3;
            const defects = isPass ? 0 : Math.floor(Math.random() * 5) + 1;
            
            ctx.update({ 
                VisionStatus: "Ready",
                InspectionResult: isPass ? "PASS" : "FAIL",
                DefectCount: defects
            });
            
            window.HMI.Sim.AlarmManager.logEvent(`Vision Inference Complete. Result: ${isPass ? "PASS" : "FAIL"}`);
            if (onComplete) onComplete();
        }, delay);
    }
}

window.HMI.Sim.Vision = new VisionSimulator();
