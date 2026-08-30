window.Screens['door_warning'] = `
<div class="screen-container">
    <div class="overlay">
        <div class="modal warning">
            <h1>DOOR OPEN</h1>
            <p style="font-size: 32px; font-weight: bold; margin-bottom: 20px;">
                Inspection Paused
            </p>
            <p style="font-size: 24px; margin-bottom: 30px; color: var(--text-dark);">
                The safety enclosure door is open.<br>
                Please close the safety door to resume.
            </p>
            <div style="display: flex; gap: 20px; justify-content: center;">
                <button class="btn success" id="btn-resume-door" style="padding: 20px 40px; font-size: 24px;" disabled onclick="toggleDoor()">SIM: CLOSE DOOR & RESUME</button>
                <button class="btn danger" style="padding: 20px 40px; font-size: 24px;" onclick="activateEstop()">E-STOP</button>
            </div>
        </div>
    </div>
</div>
`;

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'door_warning') {
        subscribeToTag('DoorStatus', (val) => {
            const btn = document.getElementById('btn-resume-door');
            if(btn) {
                if (val === 'Closed') {
                    btn.disabled = false;
                } else {
                    btn.disabled = false; // We use this button to simulate closing the door
                }
            }
        });
    }
});
