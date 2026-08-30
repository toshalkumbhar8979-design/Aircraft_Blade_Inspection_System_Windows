/**
 * Mimic.js
 * SVG Machine Mimic logic.
 */

window.HMI = window.HMI || {};
window.HMI.UI = window.HMI.UI || {};

class MimicController {
    constructor() {
        document.addEventListener('screenLoaded', () => this.injectMimic());
        window.HMI.Context.subscribe((state) => this.updateMimic(state));
    }

    injectMimic() {
        const containers = document.querySelectorAll('.mimic-container:not(.initialized)');
        containers.forEach(c => {
            c.innerHTML = `
                <svg class="mimic-svg" viewBox="0 0 400 400" preserveAspectRatio="xMidYMid meet">
                    <!-- Static Frame -->
                    <rect x="50" y="350" width="300" height="20" class="mimic-frame" />
                    
                    <!-- Rotary Base & Table -->
                    <rect x="150" y="300" width="100" height="50" class="mimic-rotary-base" />
                    
                    <!-- Group rotated by Rotary -->
                    <g id="mimic-grp-rotary" class="mimic-rotary-table">
                        <ellipse cx="200" cy="300" rx="80" ry="10" />
                        <!-- Blade Fixture -->
                        <rect x="190" y="240" width="20" height="60" fill="#555" />
                        <!-- Sword Blade -->
                        <path d="M195 240 L205 240 L205 100 L195 50 Z" class="mimic-blade" />
                    </g>
                    
                    <!-- Z Axis Rail -->
                    <rect x="30" y="20" width="20" height="330" class="mimic-rail" />
                    
                    <!-- Group translated by Z -->
                    <g id="mimic-grp-z" class="mimic-z-carriage">
                        <rect x="10" y="100" width="60" height="40" rx="5" />
                        
                        <!-- Tilt Group for Camera attached to Z -->
                        <g id="mimic-grp-tilt" class="mimic-tilt">
                            <rect x="70" y="105" width="30" height="30" class="mimic-camera" />
                            <circle cx="100" cy="120" r="10" class="mimic-lens" />
                            <polygon points="110,110 140,90 140,150 110,130" class="mimic-cam-flash" id="mimic-cam-flash" />
                        </g>
                    </g>
                </svg>
            `;
            c.classList.add('initialized');
        });
        
        // Force an immediate update
        this.updateMimic(window.HMI.Context.state);
    }

    updateMimic(state) {
        const zGrp = document.querySelectorAll('#mimic-grp-z');
        const rGrp = document.querySelectorAll('#mimic-grp-rotary');
        const tGrp = document.querySelectorAll('#mimic-grp-tilt');
        const flash = document.querySelectorAll('#mimic-cam-flash');
        
        // Z mapping (0 to 300mm maps to moving down 0 to 180px visually)
        // Actually, Z=0 usually means camera is at bottom or top. Let's map Z=0 to bottom, Z=300 to top.
        // Base position y=100. Let's map Z=0 to translate 150px, Z=300 to 0px.
        const zVal = Math.max(0, Math.min(300, state.Z_Position));
        const zTrans = 150 - (zVal * 0.5); 
        
        // R mapping (direct degrees)
        const rVal = state.Rotary_Position;
        
        // T mapping (direct degrees)
        const tVal = state.Tilt_Position;

        zGrp.forEach(el => el.style.transform = `translateY(${zTrans}px)`);
        rGrp.forEach(el => el.style.transform = `scaleX(${Math.max(0.1, Math.abs(Math.cos(rVal * Math.PI / 180)))})`);
        tGrp.forEach(el => el.style.transform = `rotate(${tVal}deg)`);
        
        // Camera flash trigger
        if (state.ImagesCaptured > (this.lastCamCount || 0)) {
            flash.forEach(el => {
                el.style.opacity = 0.8;
                setTimeout(() => el.style.opacity = 0, 100);
            });
        }
        this.lastCamCount = state.ImagesCaptured;
    }
}

window.HMI.UI.Mimic = new MimicController();
