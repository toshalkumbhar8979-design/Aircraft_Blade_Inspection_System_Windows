window.Screens['load_blade'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>LOAD BLADE</span>
    </div>
    <div class="main-content" style="display: flex; flex-direction: column; align-items: center; justify-content: center; text-align: center;">
        <h1 style="font-size: 48px; margin-bottom: 20px; color: var(--title-blue);">PREPARE FOR INSPECTION</h1>
        <p style="font-size: 28px; margin-bottom: 40px; color: var(--dark-gray);">
            1. Open Safety Door<br>
            2. Secure Blade in Fixture (Side A Up)<br>
            3. Close Safety Door<br>
            4. Press Confirm
        </p>
        
        <div style="display: flex; gap: 20px;">
            <button class="btn success" id="btn-confirm-blade" style="font-size: 32px; padding: 30px 60px;" onclick="confirmBladeLoaded()">
                CONFIRM LOADED
            </button>
            <button class="btn" style="font-size: 32px; padding: 30px 60px;" onclick="window.HMI.State.transition('READY')">
                CANCEL
            </button>
        </div>
    </div>
</div>
`;

function confirmBladeLoaded() {
    if (window.HMI.Context.get('DoorStatus') === 'Open') {
        window.HMI.UI.PopupManager.showInfo('WARNING', 'Cannot confirm while safety door is open.', 3000);
        return;
    }
    
    // Auto-home verification before inspection
    window.HMI.UI.PopupManager.showInfo('INITIALIZING', 'Verifying Home Position...', 2000);
    setTimeout(() => {
        window.HMI.Sim.Recipe.startSequence();
    }, 2000);
}
