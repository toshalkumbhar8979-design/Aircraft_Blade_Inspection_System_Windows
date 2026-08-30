/**
 * RecipeEngine.js
 * Lookup table sequencing.
 */

window.HMI = window.HMI || {};
window.HMI.Sim = window.HMI.Sim || {};

class RecipeEngine {
    constructor() {
        const standardBladePoints = [];
        // Generate 32 points (16 for Side A, 16 for Side B)
        for (let i = 0; i < 32; i++) {
            const progress = i / 31; // 0 to 1
            standardBladePoints.push({
                z: Math.round(10 + (240 * progress)),
                r: Math.round(360 * progress),
                t: Math.round(5 + (40 * Math.sin(progress * Math.PI)))
            });
        }

        this.recipes = {
            "Recipe 001 - Standard Blade": standardBladePoints
        };
        
        this.currentPoints = [];
        this.isSideA = true;
    }

    addRecipe(name, points) {
        this.recipes[name] = points;
        window.HMI.Sim.AlarmManager.logEvent(`New Recipe Added: ${name}`);
    }

    deleteRecipe(name) {
        if (this.recipes[name]) {
            delete this.recipes[name];
            window.HMI.Sim.AlarmManager.logEvent(`Recipe Deleted: ${name}`);
            
            // If the deleted recipe was active, clear it
            if (window.HMI.Context.get("CurrentRecipe") === name) {
                window.HMI.Context.update({ CurrentRecipe: "None" });
                window.HMI.State.transition("READY"); // Force state out of RECIPE_SELECTED
            }
            return true;
        }
        return false;
    }

    getAvailableRecipes() {
        return Object.keys(this.recipes);
    }

    loadRecipe(name) {
        if (this.recipes[name]) {
            this.currentPoints = this.recipes[name];
            window.HMI.Context.update({ 
                CurrentRecipe: name,
                TotalPoints: this.currentPoints.length 
            });
            window.HMI.State.transition("RECIPE_SELECTED");
            window.HMI.Sim.AlarmManager.logEvent(`Recipe Loaded: ${name}`);
            return true;
        }
        return false;
    }

    startSequence() {
        if (this.currentPoints.length === 0) return;
        
        window.HMI.Context.update({
            InspectionRunning: true,
            CurrentPoint: 0,
            InspectionProgress: 0,
            ImagesCaptured: 0,
            InspectionStartTime: performance.now(),
            InspectionTime: 0
        });
        
        this.isSideA = true;
        window.HMI.State.transition("INSPECTION_SIDE_A");
        window.HMI.Sim.AlarmManager.logEvent(`Inspection Started (Side A)`);
        
        // Start recording
        window.HMI.Sim.Recorder.startRecording();
        this.nextPoint();
    }

    resumeSideB() {
        const total = this.currentPoints.length;
        window.HMI.Context.update({
            InspectionRunning: true,
            CurrentPoint: Math.floor(total / 2),
            InspectionProgress: 50
        });
        
        this.isSideA = false;
        window.HMI.State.transition("INSPECTION_SIDE_B");
        window.HMI.Sim.AlarmManager.logEvent(`Inspection Resumed (Side B)`);
        this.nextPoint();
    }

    nextPoint() {
        const ctx = window.HMI.Context;
        if (!ctx.get("InspectionRunning")) return;
        
        if (ctx.get("EmergencyStop") || ctx.get("DoorStatus") === "Open") return;

        let ptIdx = ctx.get("CurrentPoint");
        const total = this.currentPoints.length;
        const half = Math.floor(total / 2);

        if (this.isSideA && ptIdx >= half) {
            // Finished Side A (first half of points)
            ctx.update({ InspectionRunning: false });
            window.HMI.Hardware.moveTo(300, 0, 0, () => {
                window.HMI.State.transition("WAITING_FOR_BLADE_FLIP");
            });
            return;
        }

        if (!this.isSideA && ptIdx >= total) {
            // Finished Side B (second half of points)
            const elapsedTime = ((performance.now() - ctx.get("InspectionStartTime")) / 1000).toFixed(1);
            ctx.update({ 
                InspectionRunning: false,
                InspectionTime: elapsedTime
            });
            window.HMI.State.transition("IMAGE_PROCESSING");
            window.HMI.Hardware.processImages(() => {
                // Generate Report using actual vision inference results
                const recipeName = ctx.get("CurrentRecipe");
                const result = ctx.get("InspectionResult") || "PASS";
                const defects = ctx.get("DefectCount") || 0;
                const dt = new Date();
                const timeStr = `${dt.getFullYear()}-${String(dt.getMonth()+1).padStart(2,'0')}-${String(dt.getDate()).padStart(2,'0')} ${String(dt.getHours()).padStart(2,'0')}:${String(dt.getMinutes()).padStart(2,'0')}`;
                
                window.HMI.Sim.ReportDB = window.HMI.Sim.ReportDB || [];
                window.HMI.Sim.ReportDB.unshift({
                    id: "B" + Math.floor(Math.random() * 9000 + 1000),
                    time: timeStr,
                    recipe: recipeName,
                    result: result,
                    defects: defects,
                    points: total,
                    inspectionTime: elapsedTime
                });

                window.HMI.State.transition("RESULT_READY");
                window.HMI.Sim.Recorder.stopRecording();
            });
            return;
        }

        const point = this.currentPoints[ptIdx];
        
        window.HMI.Hardware.moveTo(point.z, point.r, point.t, () => {
            if (!ctx.get("InspectionRunning")) return;

            window.HMI.Hardware.triggerCamera(() => {
                ptIdx++;
                ctx.update({
                    CurrentPoint: ptIdx,
                    InspectionProgress: Math.floor((ptIdx / total) * 100)
                });
                
                const saveDelay = window.HMI.Config.getAdjustedDelay(window.HMI.Config.Delays.ImageSave);
                setTimeout(() => this.nextPoint(), saveDelay);
            });
        });
    }

    stopInspection() {
        window.HMI.Context.update({ InspectionRunning: false });
        window.HMI.Hardware.stopMotion();
        window.HMI.Sim.Recorder.stopRecording();
    }
}

window.HMI.Sim.Recipe = new RecipeEngine();
