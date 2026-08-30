window.Screens['flip_prompt'] = `
<div class="screen-container">
    <div class="overlay">
        <div class="modal warning">
            <h1>ATTENTION REQUIRED</h1>
            <p style="font-size: 28px; margin-bottom: 30px; color: var(--text-dark);">
                SIDE A INSPECTION COMPLETE<br><br>
                Please open the door, flip the blade to Side B, close the door, and press RESUME.
            </p>
            <div style="display: flex; gap: 20px; justify-content: center;">
                <button class="btn primary" style="padding: 20px 40px; font-size: 24px;" onclick="resumeInspectionSideB()">RESUME INSPECTION</button>
                <button class="btn danger" style="padding: 20px 40px; font-size: 24px;" onclick="window.HMI.UI.App.navigateTo('dashboard')">ABORT</button>
            </div>
        </div>
    </div>
</div>
`;
