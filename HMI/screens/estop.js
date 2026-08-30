window.Screens['estop'] = `
<div class="screen-container">
    <div class="overlay">
        <div class="modal">
            <h1>EMERGENCY STOP<br>ACTIVATED</h1>
            <p style="font-size: 28px; margin-bottom: 30px; font-weight: bold; color: var(--text-dark);">
                Machine Disabled<br>
                Inspection Aborted
            </p>
            <p style="font-size: 20px; margin-bottom: 30px; color: #555;">
                Clear the physical E-Stop button on the panel, then press Reset below to restore power to servos.
            </p>
            <div style="display: flex; gap: 20px; justify-content: center;">
                <button class="btn success" style="padding: 20px 60px; font-size: 28px;" onclick="resetEstop()">RESET SYSTEM</button>
            </div>
        </div>
    </div>
</div>
`;
