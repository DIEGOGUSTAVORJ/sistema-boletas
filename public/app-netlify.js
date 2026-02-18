const SECCIONES_INFO = {
    mos: { nombre: 'Materias Comunes "MOS"', color: 'mos' },
    diseno: { nombre: 'Diseño Gráfico Digital', color: 'diseno' },
    desarrollo: { nombre: 'Desarrollador de Sistemas y Redes', color: 'desarrollo' },
    asistente: { nombre: 'Asistente Ejecutivo en Alta Dirección de Empresas', color: 'asistente' },
    ingles: { nombre: 'Materias de Inglés', color: 'desarrollo' }
};

let currentUser = null;
let modoEdicion = false;
let passwordEdicion = null;
let materiasData = {};

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(screenId).classList.add('active');
}

function showAlert(id, msg, type) {
    document.getElementById(id).innerHTML = \`<div class="alert alert-\${type}">\${msg}</div>\`;
    setTimeout(() => document.getElementById(id).innerHTML = '', 4000);
}

async function apiRequest(endpoint, data = {}) {
    try {
        const res = await fetch(\`/.netlify/functions/\${endpoint}\`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await res.json();
    } catch (e) {
        return { success: false, message: 'Error de conexión' };
    }
}

window.addEventListener('DOMContentLoaded', () => {
    const data = localStorage.getItem('currentUser');
    if (data) {
        currentUser = JSON.parse(data);
        loadUserData();
    } else {
        showScreen('loginScreen');
    }
});

document.getElementById('registerForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const nombre = document.getElementById('nombreCompleto').value.trim();
    const cred = document.getElementById('credencial').value.trim();
    const esp = document.getElementById('especialidad').value;
    const pass = document.getElementById('password').value;
    const conf = document.getElementById('confirmPassword').value;
    
    if (!esp) return showAlert('registerAlert', 'Selecciona especialidad', 'error');
    if (pass !== conf) return showAlert('registerAlert', 'Contraseñas no coinciden', 'error');
    
    const r = await apiRequest('register', { nombre_completo: nombre, credencial: cred, especialidad: esp, password: pass });
    if (r.success) {
        showAlert('registerAlert', 'Registro exitoso!', 'success');
        setTimeout(() => { this.reset(); showScreen('loginScreen'); }, 1500);
    } else {
        showAlert('registerAlert', r.message, 'error');
    }
});

document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    const cred = document.getElementById('loginCredencial').value.trim();
    const pass = document.getElementById('loginPassword').value;
    const r = await apiRequest('login', { credencial: cred, password: pass });
    if (r.success) {
        currentUser = r.data;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        this.reset();
        await loadUserData();
    } else {
        showAlert('loginAlert', r.message, 'error');
    }
});

async function loadUserData() {
    showScreen('loadingScreen');
    const r = await apiRequest('get-user-data', { usuario_id: currentUser.id });
    if (r.success) {
        materiasData = r.data.materias;
        loadDashboard();
        showScreen('dashboardScreen');
    } else {
        showAlert('loginAlert', 'Error al cargar', 'error');
        localStorage.removeItem('currentUser');
        currentUser = null;
        showScreen('loginScreen');
    }
}

function loadDashboard() {
    if (!currentUser) return;
    document.getElementById('userName').textContent = currentUser.nombre_completo;
    document.getElementById('userEspecialidad').textContent = currentUser.especialidad === 'computacion' ? 'Computación' : 'Inglés';
    document.getElementById('userCredencial').textContent = currentUser.credencial;
    document.getElementById('editModeIndicator').style.display = modoEdicion ? 'block' : 'none';
    
    const cont = document.getElementById('materiasContainer');
    cont.innerHTML = '';
    
    for (const [sk, mats] of Object.entries(materiasData)) {
        if (!SECCIONES_INFO[sk]) continue;
        const si = SECCIONES_INFO[sk];
        const div = document.createElement('div');
        div.className = \`seccion-materias seccion-\${si.color}\`;
        const cnt = mats.length;
        const comp = mats.filter(m => m.calificacion && m.boletaImage).length;
        
        div.innerHTML = \`<div class="seccion-header"><h3>\${si.nombre}</h3>\${cnt > 0 ? \`<div class="seccion-badge">\${comp}/\${cnt}</div>\` : ''}</div>\`;
        
        if (cnt === 0) {
            div.innerHTML += '<div class="seccion-vacia">📚 Próximamente</div>';
        } else {
            mats.forEach(m => {
                const bloq = m.bloqueado && !modoEdicion;
                const dis = bloq ? 'disabled' : '';
                const pe = bloq ? 'pointer-events:none;opacity:0.6;' : '';
                let clase = '', extra = '';
                if (m.calificacion) {
                    if (m.calificacion >= 7) { clase = 'calificacion-aprobada'; extra = ' ✅'; }
                    else { clase = 'calificacion-reprobada'; extra = ' ❌'; }
                }
                const card = document.createElement('div');
                card.className = 'materia-card';
                card.innerHTML = \`
                    <h3>\${m.nombre} \${bloq ? '🔒' : (modoEdicion && m.bloqueado ? '🔓' : '')}</h3>
                    <div class="form-group">
                        <label>Calificación\${extra}</label>
                        <input type="number" min="0" max="10" step="0.1" value="\${m.calificacion||''}" 
                               class="\${clase}" \${dis} onchange="updateCalificacion('\${m.id}',this.value)">
                    </div>
                    <div class="form-group">
                        <label>Boleta</label>
                        <div class="file-upload \${m.boletaImage?'has-file':''}" style="\${pe}" 
                             onclick="\${bloq?'':\`document.getElementById('f\${m.id}').click()\`}">
                            <div class="upload-icon">\${m.boletaImage?'✅':'📤'}</div>
                            <p>\${m.boletaImage?(bloq?'Guardada 🔒':'Click para cambiar'):'Subir boleta'}</p>
                            \${m.boletaImage?\`<img src="\${m.boletaImage}" class="preview-image">\`:''}
                        </div>
                        <input type="file" id="f\${m.id}" accept="image/*" \${dis} onchange="uploadBoleta('\${m.id}',this)">
                    </div>
                \`;
                div.appendChild(card);
            });
        }
        cont.appendChild(div);
    }
    updateStats();
}

async function updateCalificacion(id, val) {
    if (val < 0 || val > 10) { alert('0-10'); await loadUserData(); return; }
    const r = await apiRequest('update-calificacion', { 
        materia_id: id, calificacion: val ? parseFloat(val) : null, 
        modo_edicion: modoEdicion, password_edicion: passwordEdicion 
    });
    r.success ? await loadUserData() : (alert(r.message), await loadUserData());
}

async function uploadBoleta(id, inp) {
    const f = inp.files[0];
    if (!f) return;
    if (!f.type.startsWith('image/')) { alert('Solo imágenes'); inp.value = ''; return; }
    const r = new FileReader();
    r.onload = async (e) => {
        const res = await apiRequest('upload-boleta', { 
            materia_id: id, boleta_image: e.target.result, 
            modo_edicion: modoEdicion, password_edicion: passwordEdicion 
        });
        res.success ? await loadUserData() : (alert(res.message), inp.value = '');
    };
    r.readAsDataURL(f);
}

function updateStats() {
    let tot = 0, comp = 0, cals = [];
    for (const ms of Object.values(materiasData)) {
        tot += ms.length;
        ms.forEach(m => {
            if (m.calificacion && m.boletaImage) comp++;
            if (m.calificacion) cals.push(parseFloat(m.calificacion));
        });
    }
    const prom = cals.length ? (cals.reduce((a,b) => a+b, 0) / cals.length).toFixed(1) : '0.0';
    const prog = tot ? (comp / tot) * 100 : 0;
    document.getElementById('materiasCompletadas').textContent = \`\${comp}/\${tot}\`;
    document.getElementById('promedio').textContent = prom;
    document.getElementById('progressFill').style.width = \`\${prog}%\`;
}

function toggleEditMode() {
    if (!modoEdicion) {
        const p = prompt('Contraseña:');
        if (!p) return;
        if (p === '1C0T0LUC41') {
            modoEdicion = true; passwordEdicion = p;
            alert('✅ Modo edición ON'); loadDashboard();
        } else alert('❌ Incorrecta');
    } else {
        modoEdicion = false; passwordEdicion = null;
        alert('🔒 Modo edición OFF'); loadDashboard();
    }
}

function imprimirBoletas() {
    let hay = false;
    for (const ms of Object.values(materiasData)) {
        if (ms.some(m => m.boletaImage)) { hay = true; break; }
    }
    if (!hay) return alert('No hay boletas');
    window.print();
}

function logout() {
    localStorage.removeItem('currentUser');
    currentUser = null; modoEdicion = false; passwordEdicion = null; materiasData = {};
    showScreen('loginScreen');
}
