window.Screens['recipe'] = `
<div class="screen-container">
    <div class="top-bar">
        <span>RECIPE MANAGEMENT</span>
    </div>
    <div class="main-content" style="display: flex; gap: 20px;">
        <div style="flex: 1; border: 2px solid var(--dark-gray); background: white; display: flex; flex-direction: column;">
            <div style="background: var(--dark-gray); color: white; padding: 10px; font-weight: bold; font-size: 20px;">Available Recipes</div>
            <ul id="recipe-list" style="list-style: none; padding: 0; margin: 0; font-size: 24px; cursor: pointer; flex: 1; overflow-y: auto;">
                <!-- Populated dynamically -->
            </ul>
            <div style="padding: 10px; background: #eee; text-align: center; border-top: 2px solid var(--dark-gray);">
                <button class="btn success" style="width: 100%; padding: 15px; font-size: 20px;" onclick="startNewRecipeFlow()">NEW RECIPE</button>
            </div>
        </div>
        <div style="flex: 1; display: flex; flex-direction: column; gap: 20px;">
            <div class="panel">
                <div class="panel-title">RECIPE DETAILS</div>
                <div style="font-size: 20px; line-height: 1.5;">
                    <strong>Selected:</strong> <span id="sel-recipe-name" style="color: var(--title-blue);">None</span><br><br>
                    <strong>Inspection Points:</strong> <span id="sel-recipe-pts">0</span><br>
                    <strong>Camera Exposure:</strong> 15ms<br>
                    <strong>AI Model:</strong> v2.4.1<br>
                </div>
            </div>
            <button class="btn primary" style="font-size: 24px; padding: 20px;" onclick="loadSelectedRecipeV5()">LOAD RECIPE</button>
        </div>
    </div>
    <div class="bottom-bar">
        <button class="nav-btn" onclick="window.HMI.UI.App.navigateTo('dashboard')">BACK TO DASHBOARD</button>
    </div>
</div>
`;

let v5TempSelectedRecipe = "";
let newRecipeDraftName = "";
let newRecipeDraftPoints = [];

function selectRecipeV5(name, pts) {
    v5TempSelectedRecipe = name;
    const nameEl = document.getElementById('sel-recipe-name');
    const ptsEl = document.getElementById('sel-recipe-pts');
    if (nameEl) nameEl.innerText = name;
    if (ptsEl) ptsEl.innerText = pts;
    
    const list = document.getElementById('recipe-list');
    if (list) {
        for(let li of list.children) {
            if(li.innerText === name) {
                li.style.background = '#e0e0e0';
            } else {
                li.style.background = 'white';
            }
        }
    }
}

function loadSelectedRecipeV5() {
    if (v5TempSelectedRecipe) {
        if (window.HMI.Sim.Recipe.loadRecipe(v5TempSelectedRecipe)) {
            window.HMI.UI.PopupManager.showInfo("SUCCESS", "Recipe Loaded Successfully", 2000);
        }
    }
}

function refreshRecipeList() {
    const listEl = document.getElementById('recipe-list');
    if (!listEl) return;
    listEl.innerHTML = '';
    
    const recipes = window.HMI.Sim.Recipe.getAvailableRecipes();
    recipes.forEach(r => {
        const pts = window.HMI.Sim.Recipe.recipes[r].length;
        const li = document.createElement('li');
        li.style = "padding: 15px; border-bottom: 1px solid #ccc;";
        li.innerText = r;
        li.onclick = () => selectRecipeV5(r, pts);
        listEl.appendChild(li);
    });
    
    // Maintain selection or fallback to CurrentRecipe
    if (v5TempSelectedRecipe && recipes.includes(v5TempSelectedRecipe)) {
        selectRecipeV5(v5TempSelectedRecipe, window.HMI.Sim.Recipe.recipes[v5TempSelectedRecipe].length);
    } else {
        const curr = window.HMI.Context.get('CurrentRecipe');
        if (curr && curr !== 'None' && recipes.includes(curr)) {
            selectRecipeV5(curr, window.HMI.Sim.Recipe.recipes[curr].length);
        } else {
            selectRecipeV5("None", 0);
        }
    }
}

function startNewRecipeFlow() {
    window.HMI._startRecipeName = () => {
        const name = document.getElementById('new-recipe-name-input').value.trim();
        if (name.length > 0) {
            newRecipeDraftName = name;
            newRecipeDraftPoints = [];
            showRecipeEditorPoint();
        }
    };
    
    window.HMI.UI.PopupManager.show(`
        <h1>CREATE NEW RECIPE</h1>
        <p style="font-size: 24px; margin-bottom: 20px;">Enter a name for the new recipe:</p>
        <input type="text" id="new-recipe-name-input" style="font-size: 32px; padding: 10px; text-align: center; width: 400px; margin-bottom: 20px;" placeholder="Recipe Name">
        <div style="display: flex; gap: 20px; justify-content: center;">
            <button class="btn primary" onclick="window.HMI._startRecipeName()">START</button>
            <button class="btn" onclick="window.HMI.UI.PopupManager.hide()">CANCEL</button>
        </div>
    `, 'normal');
}

function showRecipeEditorPoint() {
    const ptIndex = newRecipeDraftPoints.length + 1;
    
    window.HMI._savePointAndNext = () => {
        const z = parseFloat(document.getElementById('new-rec-z').value) || 0;
        const r = parseFloat(document.getElementById('new-rec-r').value) || 0;
        const t = parseFloat(document.getElementById('new-rec-t').value) || 0;
        newRecipeDraftPoints.push({ z, r, t });
        showRecipeEditorPoint(); // Go to next point
    };

    window.HMI._saveRecipeFinal = () => {
        const z = parseFloat(document.getElementById('new-rec-z').value) || 0;
        const r = parseFloat(document.getElementById('new-rec-r').value) || 0;
        const t = parseFloat(document.getElementById('new-rec-t').value) || 0;
        newRecipeDraftPoints.push({ z, r, t });
        
        // Save to engine
        window.HMI.Sim.Recipe.addRecipe(newRecipeDraftName, newRecipeDraftPoints);
        window.HMI.UI.PopupManager.hide();
        refreshRecipeList();
    };
    
    window.HMI.UI.PopupManager.show(`
        <h1>RECIPE EDITOR: ${newRecipeDraftName}</h1>
        <p style="font-size: 24px; margin-bottom: 20px;">Enter Target Values for <strong>Point ${ptIndex}</strong>:</p>
        <div class="grid-2col" style="gap: 15px; margin-bottom: 20px; text-align: left; width: 300px; margin: 0 auto 30px;">
            <span style="font-size: 24px;">Z Axis:</span> <input type="number" id="new-rec-z" value="0" style="font-size: 24px; padding: 5px; width: 100px;">
            <span style="font-size: 24px;">Rotary:</span> <input type="number" id="new-rec-r" value="0" style="font-size: 24px; padding: 5px; width: 100px;">
            <span style="font-size: 24px;">Tilt:</span> <input type="number" id="new-rec-t" value="0" style="font-size: 24px; padding: 5px; width: 100px;">
        </div>
        <div style="display: flex; gap: 20px; justify-content: center;">
            <button class="btn primary" onclick="window.HMI._savePointAndNext()">NEXT POINT</button>
            <button class="btn success" onclick="window.HMI._saveRecipeFinal()">FINISH & SAVE</button>
            <button class="btn danger" onclick="window.HMI.UI.PopupManager.hide()">DISCARD</button>
        </div>
    `, 'normal');
}

document.addEventListener('screenLoaded', (e) => {
    if (e.detail.screenId === 'recipe') {
        refreshRecipeList();
    }
});
