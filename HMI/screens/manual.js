window.Screens['manual'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>MANUAL MODE</span>
    </div>
    <div class="main-content" style="display: flex; gap: 20px;">
        <div style="flex: 2; display: flex; flex-direction: column; gap: 20px;">
            <div class="panel">
                <div class="panel-title">AXIS JOG CONTROLS</div>
                <div class="grid-2col" style="align-items: center; row-gap: 20px;">
                    <div style="font-size: 24px; font-weight: bold;">Z Axis</div>
                    <div style="display: flex; gap: 10px;">
                        <button class="btn" style="flex: 1;" onpointerdown="startJogV5('Z', -1)" onpointerup="stopJogV5()" onpointerleave="stopJogV5()">JOG -</button>
                        <button class="btn" style="flex: 1;" onpointerdown="startJogV5('Z', 1)" onpointerup="stopJogV5()" onpointerleave="stopJogV5()">JOG +</button>
                    </div>
                    
                    <div style="font-size: 24px; font-weight: bold;">Rotary Axis</div>
                    <div style="display: flex; gap: 10px;">
                        <button class="btn" style="flex: 1;" onpointerdown="startJogV5('Rotary', -1)" onpointerup="stopJogV5()" onpointerleave="stopJogV5()">JOG -</button>
                        <button class="btn" style="flex: 1;" onpointerdown="startJogV5('Rotary', 1)" onpointerup="stopJogV5()" onpointerleave="stopJogV5()">JOG +</button>
                    </div>

                    <div style="font-size: 24px; font-weight: bold;">Tilt Axis</div>
                    <div style="display: flex; gap: 10px;">
                        <button class="btn" style="flex: 1;" onpointerdown="startJogV5('Tilt', -1)" onpointerup="stopJogV5()" onpointerleave="stopJogV5()">JOG -</button>
                        <button class="btn" style="flex: 1;" onpointerdown="startJogV5('Tilt', 1)" onpointerup="stopJogV5()" onpointerleave="stopJogV5()">JOG +</button>
                    </div>
                </div>
            </div>
            
            <div class="panel">
                <div class="panel-title">LIVE POSITIONS</div>
                <div class="grid-2col">
                    <div class="data-row">
                        <span class="label">Z:</span>
                        <div class="data-box" id="man-z">0.00</div>
                    </div>
                    <div class="data-row">
                        <span class="label">Rotary:</span>
                        <div class="data-box" id="man-r">0.00</div>
                    </div>
                    <div class="data-row">
                        <span class="label">Tilt:</span>
                        <div class="data-box" id="man-t">0.00</div>
                    </div>
                </div>
            </div>
        </div>

        <div style="flex: 1; display: flex; flex-direction: column; gap: 15px;">
            <button class="btn primary" style="height: 80px;" onclick="window.HMI.UI.App.navigateTo('homing')">HOME MACHINE</button>
            <button class="btn danger" style="height: 80px;" onclick="stopJogV5()">STOP MOTION</button>
            <button class="btn" style="height: 60px; margin-top: auto;" onclick="window.HMI.State.transition('READY'); window.HMI.UI.App.navigateTo('dashboard');">BACK TO DASHBOARD</button>
        </div>
    </div>
</div>
`;

function startJogV5(axis, dir) {
    if (window.HMI.Context.get("MachineStatus") !== "MANUAL_MODE") return;
    
    const target = dir > 0 ? 1000 : -1000; 
    const cZ = window.HMI.Context.get('Z_Position');
    const cR = window.HMI.Context.get('Rotary_Position');
    const cT = window.HMI.Context.get('Tilt_Position');
    
    if (axis === 'Z') window.HMI.Hardware.moveTo(target, cR, cT);
    if (axis === 'Rotary') window.HMI.Hardware.moveTo(cZ, target, cT);
    if (axis === 'Tilt') window.HMI.Hardware.moveTo(cZ, cR, target);
}

function stopJogV5() {
    window.HMI.Hardware.stopMotion();
}

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'manual') {
        window.HMI.Context.subscribe((state) => {
            const zEl = document.getElementById('man-z');
            const rEl = document.getElementById('man-r');
            const tEl = document.getElementById('man-t');
            
            if(zEl) zEl.innerText = state.Z_Position.toFixed(2);
            if(rEl) rEl.innerText = state.Rotary_Position.toFixed(2);
            if(tEl) tEl.innerText = state.Tilt_Position.toFixed(2);
        });
    }
});
