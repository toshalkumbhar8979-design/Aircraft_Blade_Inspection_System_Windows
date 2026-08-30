/**
 * config.js
 * Central Configuration for the Blade Inspection Station Simulator.
 */

window.HMI = window.HMI || {};

window.HMI.Config = {
    // Authentication
    ENGINEER_PIN: "1234",

    // Machine Kinematics Defaults (at 1x speed)
    Speeds: {
        Z_Axis: 80.0,       // mm/s
        Rotary: 60.0,       // deg/s
        Tilt: 45.0,         // deg/s
        Homing: 40.0        // mm/s
    },

    // Delays (in milliseconds, at 1x speed)
    Delays: {
        CameraCapture: 500,
        ImageSave: 200,
        VisionProcessing: 3000
    },

    // Simulation Engine
    SimulationFPS: 60,
    SimulationSpeedMultiplier: 1.0, // Can be 0.5, 1, 2, 5, or 1000 (Instant)

    // Helper to get adjusted delay based on sim speed
    getAdjustedDelay(baseMs) {
        if (this.SimulationSpeedMultiplier > 100) return 0; // Instant
        return baseMs / this.SimulationSpeedMultiplier;
    },

    // Helper to get adjusted speed based on sim speed
    getAdjustedSpeed(baseSpeed) {
        if (this.SimulationSpeedMultiplier > 100) return baseSpeed * 1000;
        return baseSpeed * this.SimulationSpeedMultiplier;
    }
};
