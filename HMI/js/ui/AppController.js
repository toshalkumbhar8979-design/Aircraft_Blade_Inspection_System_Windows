/**
 * AppController.js
 */

window.HMI = window.HMI || {};
window.HMI.UI = window.HMI.UI || {};
window.Screens = window.Screens || {};

class AppController {
    constructor() {
        this.currentScreenId = null;
        
        document.addEventListener('DOMContentLoaded', () => {
            this.setupScaling();
            
            // Subscriptions to Context
            window.HMI.Context.subscribe((state) => {
                this.handleStateChange(state);
                this.updateFooter(state);
                this.updateReplayBanner(state);
            });
            
            // Hidden engineering panel hook
            const titleBar = document.getElementById('hmi-header-title');
            if (titleBar) {
                let pressTimer;
                titleBar.addEventListener('mousedown', () => {
                    pressTimer = window.setTimeout(() => {
                        window.HMI.UI.PopupManager.showEngineerLogin();
                    }, 5000); // 5 second long press
                });
                titleBar.addEventListener('mouseup', () => clearTimeout(pressTimer));
                titleBar.addEventListener('mouseleave', () => clearTimeout(pressTimer));
            }

            setInterval(() => {
                const d = new Date();
                const el = document.getElementById('ftr-date');
                if (el) el.innerText = d.toLocaleDateString() + ' ' + d.toLocaleTimeString();
            }, 1000);
        });
    }

    handleStateChange(state) {
        const mStatus = state.MachineStatus;
        switch (mStatus) {
            case 'BOOTING':
                this.navigateTo('startup');
                break;
            case 'AUTO_HOMING':
                this.navigateTo('homing');
                break;
            case 'READY':
                if (this.currentScreenId !== 'recipe' && this.currentScreenId !== 'settings' && this.currentScreenId !== 'manual' && this.currentScreenId !== 'vision' && this.currentScreenId !== 'alarms') {
                    this.navigateTo('dashboard');
                }
                break;
            case 'RECIPE_SELECTED':
                this.navigateTo('dashboard');
                break;
            case 'WAITING_FOR_BLADE':
                this.navigateTo('load_blade');
                break;
            case 'INSPECTION_SIDE_A':
            case 'INSPECTION_SIDE_B':
                this.navigateTo('inspection');
                break;
            case 'WAITING_FOR_BLADE_FLIP':
                window.HMI.UI.PopupManager.show(`
                    <h1>ATTENTION REQUIRED</h1>
                    <p style="font-size: 28px; margin-bottom: 30px; color: var(--text-dark);">
                        SIDE A INSPECTION COMPLETE<br><br>
                        Please flip the blade to Side B, and press RESUME.
                    </p>
                    <div style="display: flex; gap: 20px; justify-content: center;">
                        <button class="btn primary" style="padding: 20px 40px; font-size: 24px;" onclick="window.HMI.Sim.Recipe.resumeSideB(); window.HMI.UI.PopupManager.hide();">RESUME INSPECTION</button>
                    </div>
                `, 'warning');
                break;
            case 'IMAGE_PROCESSING':
                this.navigateTo('processing');
                break;
            case 'RESULT_READY':
                this.navigateTo('result');
                break;
            case 'EMERGENCY_STOP':
                window.HMI.UI.PopupManager.show(`
                    <h1>EMERGENCY STOP ACTIVATED</h1>
                    <p style="font-size: 28px; margin-bottom: 30px;">Machine Disabled.</p>
                    <button class="btn success" style="padding: 20px 60px; font-size: 28px;" onclick="window.HMI.Hardware.resetEstop(); window.HMI.UI.PopupManager.hide();">RESET SYSTEM</button>
                `, 'normal');
                break;
            case 'DOOR_OPEN':
                window.HMI.UI.PopupManager.show(`
                    <h1>DOOR OPEN</h1>
                    <p style="font-size: 28px; margin-bottom: 30px;">Inspection Paused. Close door to resume.</p>
                    <button class="btn success" style="padding: 20px 60px; font-size: 28px;" onclick="window.HMI.Sim.PLC.toggleDoor(); window.HMI.Sim.Recipe.nextPoint(); window.HMI.UI.PopupManager.hide();">SIM: CLOSE DOOR & RESUME</button>
                `, 'warning');
                break;
            case 'MANUAL_MODE':
                this.navigateTo('manual');
                break;
        }
    }

    updateFooter(state) {
        const plc = document.getElementById('ftr-plc');
        const servo = document.getElementById('ftr-servo');
        const vis = document.getElementById('ftr-vis');
        const cam = document.getElementById('ftr-cam');
        const usr = document.getElementById('ftr-usr');

        if (plc) plc.innerHTML = `PLC: <span class="${state.PLCStatus === 'Connected' ? 'ftr-ok' : 'ftr-err'}">${state.PLCStatus}</span>`;
        if (servo) servo.innerHTML = `Servo: <span class="${state.ServoStatus === 'OK' ? 'ftr-ok' : 'ftr-err'}">${state.ServoStatus}</span>`;
        if (vis) vis.innerHTML = `Vision: <span class="${state.VisionStatus !== 'Error' ? 'ftr-ok' : 'ftr-err'}">${state.VisionStatus}</span>`;
        if (cam) cam.innerHTML = `Cam: <span class="${state.CameraStatus === 'Online' ? 'ftr-ok' : 'ftr-err'}">${state.CameraStatus}</span>`;
        if (usr) usr.innerText = `User: ${state.CurrentUser}`;
    }
    
    updateReplayBanner(state) {
        const banner = document.getElementById('hmi-replay-banner');
        if (banner) {
            if (state.ReplayModeActive) {
                banner.style.display = 'flex';
                document.getElementById('replay-speed').innerText = window.HMI.Config.SimulationSpeedMultiplier + "x";
            } else {
                banner.style.display = 'none';
            }
        }
    }

    navigateTo(screenId) {
        if (!window.Screens[screenId] || this.currentScreenId === screenId) return;
        
        const screenContainer = document.getElementById('hmi-views');
        if (!screenContainer) return;

        this.currentScreenId = screenId;
        screenContainer.innerHTML = window.Screens[screenId];

        const event = new CustomEvent('screenLoaded', { detail: { screenId: screenId } });
        document.dispatchEvent(event);
    }

    setupScaling() {
        const updateScaling = () => {
            const bezel = document.getElementById('hmi-bezel');
            const screen = document.getElementById('hmi-screen');
            if (!bezel || !screen) return;
            
            const bezelWidth = bezel.clientWidth - 60;
            const bezelHeight = bezel.clientHeight - 60;
            const scaleX = bezelWidth / 1024;
            const scaleY = bezelHeight / 600;
            const scale = Math.min(scaleX, scaleY);
            
            const scaledWidth = 1024 * scale;
            const scaledHeight = 600 * scale;
            const translateX = (bezelWidth - scaledWidth) / 2;
            const translateY = (bezelHeight - scaledHeight) / 2;
            
            screen.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
        };
        window.addEventListener('resize', updateScaling);
        setTimeout(updateScaling, 100);
    }
}

window.HMI.UI.App = new AppController();
