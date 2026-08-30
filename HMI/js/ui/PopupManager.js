/**
 * PopupManager.js
 */

window.HMI = window.HMI || {};
window.HMI.UI = window.HMI.UI || {};

class PopupManager {
    constructor() {
        // Assume layer is added in index.html
        this.layer = document.getElementById('hmi-popup-layer');
        this.content = document.getElementById('hmi-popup-content');
    }

    show(html, type = 'normal') {
        if (!this.layer) {
            this.layer = document.getElementById('hmi-popup-layer');
            this.content = document.getElementById('hmi-popup-content');
        }
        this.content.innerHTML = html;
        this.content.className = 'modal ' + type;
        this.layer.style.display = 'flex';
    }

    hide() {
        this.layer.style.display = 'none';
        this.content.innerHTML = '';
    }

    showAlarmPopup(msg) {
        window.HMI._popupAcknowledge = () => { this.hide(); };
        this.show(`
            <h1>ALARM</h1>
            <p style="font-size: 32px; font-weight: bold; margin-bottom: 20px; color: var(--status-red);">${msg}</p>
            <div style="display: flex; gap: 20px; justify-content: center;">
                <button class="btn danger" onclick="window.HMI._popupAcknowledge()">ACKNOWLEDGE</button>
            </div>
        `, 'warning');
    }

    showInfo(title, message, durationMs = 0) {
        let btnHtml = '';
        if (durationMs === 0) {
            btnHtml = `<div style="margin-top: 20px; text-align: center;"><button class="btn primary" onclick="window.HMI.UI.PopupManager.hide()">OK</button></div>`;
        }
        this.show(`
            <h1 style="color: var(--title-blue);">${title}</h1>
            <p style="font-size: 24px;">${message}</p>
            ${btnHtml}
        `, 'normal');
        if (durationMs > 0) setTimeout(() => this.hide(), durationMs);
    }

    showEngineerLogin() {
        const currentUser = window.HMI.Context.get('CurrentUser');
        if (currentUser === "ENGINEER") {
            // If already Engineer, show the panel or allow logout
            window.HMI._logout = () => {
                window.HMI.Context.update({ CurrentUser: "OPERATOR" });
                this.hide();
            };
            this.show(`
                <h1>ENGINEERING MODE ACTIVE</h1>
                <div style="display: flex; gap: 20px; justify-content: center; margin-top: 30px;">
                    <button class="btn warning" onclick="window.HMI.UI.PopupManager.showEngineeringPanel()">OPEN SIM PANEL</button>
                    <button class="btn danger" onclick="window.HMI._logout()">LOGOUT TO OPERATOR</button>
                    <button class="btn" onclick="window.HMI.UI.PopupManager.hide()">CLOSE</button>
                </div>
            `, 'normal');
            return;
        }

        window.HMI._authEngineer = () => {
            const pin = document.getElementById('eng-pin-input').value;
            if (pin === window.HMI.Config.ENGINEER_PIN) {
                window.HMI.Context.update({ CurrentUser: "ENGINEER" });
                this.showEngineeringPanel();
            } else {
                document.getElementById('eng-err').style.display = 'block';
            }
        };

        this.show(`
            <h1>ENGINEER LOGIN</h1>
            <p style="font-size: 24px; margin-bottom: 20px;">Enter Authentication PIN to access simulation overrides.</p>
            <input type="password" id="eng-pin-input" style="font-size: 32px; padding: 10px; text-align: center; width: 200px; margin-bottom: 10px;">
            <div id="eng-err" style="color: red; display: none; margin-bottom: 20px;">Invalid PIN</div>
            <div style="display: flex; gap: 20px; justify-content: center;">
                <button class="btn primary" onclick="window.HMI._authEngineer()">LOGIN</button>
                <button class="btn" onclick="window.HMI.UI.PopupManager.hide()">CANCEL</button>
            </div>
        `, 'normal');
    }

    showEngineeringPanel() {
        this.show(`
            <h1>ENGINEERING SIMULATION PANEL</h1>
            <div class="grid-2col" style="gap: 15px; margin-bottom: 20px; text-align: left;">
                <button class="btn warning" onclick="window.HMI.Sim.PLC.toggleDoor()">Toggle Door Open/Close</button>
                <button class="btn danger" onclick="window.HMI.Sim.PLC.triggerEstop()">Trigger E-Stop</button>
                <button class="btn danger" onclick="window.HMI.Context.update({ ServoStatus: 'Fault' }); window.HMI.Sim.PLC.stopMotion(); window.HMI.State.transition('FAULT')">Servo Fault</button>
                <button class="btn warning" onclick="window.HMI.Context.update({ CameraStatus: 'Offline' })">Camera Offline</button>
                <button class="btn warning" onclick="window.HMI.Context.update({ DockerStatus: 'Stopped' })">Stop Docker</button>
                <button class="btn danger" onclick="window.HMI.Context.update({ PLCStatus: 'Disconnected' })">PLC Comm Lost</button>
            </div>
            
            <div style="margin-bottom: 20px; font-size: 18px;">
                <strong>Simulation Speed:</strong>
                <select id="eng-speed-select" style="font-size: 18px; padding: 5px; margin-left: 10px;" onchange="window.HMI.Config.SimulationSpeedMultiplier = parseFloat(this.value);">
                    <option value="0.5">0.5x</option>
                    <option value="1.0" selected>1x</option>
                    <option value="2.0">2x</option>
                    <option value="5.0">5x</option>
                    <option value="1000">Instant</option>
                </select>
            </div>

            <button class="btn" style="padding: 15px 40px;" onclick="window.HMI.UI.PopupManager.hide()">CLOSE PANEL</button>
        `, 'normal');
        
        // Match current speed
        setTimeout(() => {
            const sel = document.getElementById('eng-speed-select');
            if (sel) sel.value = window.HMI.Config.SimulationSpeedMultiplier;
        }, 50);
    }
}

window.addEventListener('DOMContentLoaded', () => {
    window.HMI.UI.PopupManager = new PopupManager();
});
