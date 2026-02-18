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
    document.querySelectorAll('.screen').forEach(screen => {
        screen.classList.remove('active');
    });
    document.getElementById(screenId).classList.add('active');
}

function showAlert(containerId, message, type) {
    const container = document.getElementById(containerId);
    container.innerHTML = '<div class="alert alert-' + type + '">' + message + '</div>';
    setTimeout(function() {
        container.innerHTML = '';
    }, 4000);
}

async function apiRequest(endpoint, data) {
    if (!data) data = {};
    try {
        const response = await fetch('/.netlify/functions/' + endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(data)
        });
        return await response.json();
    } catch (error) {
        console.error('Error:', error);
        return { success: false, message: 'Error de conexión' };
    }
}

window.addEventListener('DOMContentLoaded', function() {
    const userData = localStorage.getItem('currentUser');
    if (userData) {
        currentUser = JSON.parse(userData);
        loadUserData();
    } else {
        showScreen('loginScreen');
    }
});

document.getElementById('registerForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const nombreCompleto = document.getElementById('nombreCompleto').value.trim();
    const credencial = document.getElementById('credencial').value.trim();
    const especialidad = document.getElementById('especialidad').value;
    const password = document.getElementById('password').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (!especialidad) {
        showAlert('registerAlert', 'Por favor selecciona una especialidad', 'error');
        return;
    }

    if (password !== confirmPassword) {
        showAlert('registerAlert', 'Las contraseñas no coinciden', 'error');
        return;
    }

    const result = await apiRequest('register', {
        nombre_completo: nombreCompleto,
        credencial: credencial,
        especialidad: especialidad,
        password: password
    });

    if (result.success) {
        showAlert('registerAlert', '¡Registro exitoso! Redirigiendo...', 'success');
        setTimeout(function() {
            document.getElementById('registerForm').reset();
            showScreen('loginScreen');
        }, 1500);
    } else {
        showAlert('registerAlert', result.message, 'error');
    }
});

document.getElementById('loginForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const credencial = document.getElementById('loginCredencial').value.trim();
    const password = document.getElementById('loginPassword').value;

    const result = await apiRequest('login', {
        credencial: credencial,
        password: password
    });

    if (result.success) {
        currentUser = result.data;
        localStorage.setItem('currentUser', JSON.stringify(currentUser));
        document.getElementById('loginForm').reset();
        await loadUserData();
    } else {
        showAlert('loginAlert', result.message, 'error');
    }
});

async function loadUserData() {
    showScreen('loadingScreen');
    
    const result = await apiRequest('get-user-data', {
        usuario_id: currentUser.id
    });
    
    if (result.success) {
        materiasData = result.data.materias;
        loadDashboard();
        showScreen('dashboardScreen');
    } else {
        showAlert('loginAlert', 'Error al cargar datos', 'error');
        localStorage.removeItem('currentUser');
        currentUser = null;
        showScreen('loginScreen');
    }
}

function loadDashboard() {
    if (!currentUser) return;

    document.getElementById('userName').textContent = currentUser.nombre_completo;
    document.getElementById('userEspecialidad').textContent = 
        currentUser.especialidad === 'computacion' ? 'Computación' : 'Inglés';
    document.getElementById('userCredencial').textContent = currentUser.credencial;
    document.getElementById('editModeIndicator').style.display = modoEdicion ? 'block' : 'none';

    const materiasContainer = document.getElementById('materiasContainer');
    materiasContainer.innerHTML = '';

    for (const seccionKey in materiasData) {
        if (!SECCIONES_INFO[seccionKey]) continue;
        
        const seccionInfo = SECCIONES_INFO[seccionKey];
        const materias = materiasData[seccionKey];
        const seccionDiv = document.createElement('div');
        seccionDiv.className = 'seccion-materias seccion-' + seccionInfo.color;

        const materiasCount = materias.length;
        const completadas = materias.filter(function(m) {
            return m.calificacion !== null && m.boletaImage !== null;
        }).length;

        let headerHTML = '<div class="seccion-header">';
        headerHTML += '<h3>' + seccionInfo.nombre + '</h3>';
        if (materiasCount > 0) {
            headerHTML += '<div class="seccion-badge">' + completadas + '/' + materiasCount + ' completadas</div>';
        }
        headerHTML += '</div>';
        seccionDiv.innerHTML = headerHTML;

        if (materiasCount === 0) {
            seccionDiv.innerHTML += '<div class="seccion-vacia">📚 Esta sección estará disponible próximamente</div>';
        } else {
            materias.forEach(function(materia) {
                const estaBloqueado = materia.bloqueado && !modoEdicion;
                const disabledAttr = estaBloqueado ? 'disabled' : '';
                const pointerEvents = estaBloqueado ? 'pointer-events: none; opacity: 0.6;' : '';
                
                let claseCalificacion = '';
                let labelExtra = '';
                if (materia.calificacion !== null) {
                    if (materia.calificacion >= 7) {
                        claseCalificacion = 'calificacion-aprobada';
                        labelExtra = ' (Aprobado ✅)';
                    } else {
                        claseCalificacion = 'calificacion-reprobada';
                        labelExtra = ' (Reprobado ❌)';
                    }
                }
                
                const card = document.createElement('div');
                card.className = 'materia-card';
                
                let cardHTML = '<h3>' + materia.nombre;
                if (estaBloqueado) cardHTML += ' 🔒';
                else if (modoEdicion && materia.bloqueado) cardHTML += ' 🔓';
                cardHTML += '</h3>';
                
                cardHTML += '<div class="form-group">';
                cardHTML += '<label>Calificación' + labelExtra + '</label>';
                cardHTML += '<input type="number" min="0" max="10" step="0.1" ';
                cardHTML += 'value="' + (materia.calificacion || '') + '" ';
                cardHTML += 'placeholder="0.0 - 10.0" ';
                cardHTML += 'class="' + claseCalificacion + '" ';
                cardHTML += disabledAttr + ' ';
                cardHTML += 'onchange="updateCalificacion(\'' + materia.id + '\', this.value)">';
                cardHTML += '</div>';
                
                cardHTML += '<div class="form-group">';
                cardHTML += '<label>Foto de Boleta</label>';
                cardHTML += '<div class="file-upload ' + (materia.boletaImage ? 'has-file' : '') + '" ';
                cardHTML += 'style="' + pointerEvents + '" ';
                if (!estaBloqueado) {
                    cardHTML += 'onclick="document.getElementById(\'file-' + materia.id + '\').click()"';
                }
                cardHTML += '>';
                cardHTML += '<div class="upload-icon">' + (materia.boletaImage ? '✅' : '📤') + '</div>';
                cardHTML += '<p>';
                if (materia.boletaImage) {
                    cardHTML += estaBloqueado ? 'Boleta guardada 🔒' : 'Boleta cargada - Click para cambiar';
                } else {
                    cardHTML += 'Haz clic para subir la boleta';
                }
                cardHTML += '</p>';
                if (materia.boletaImage) {
                    cardHTML += '<img src="' + materia.boletaImage + '" class="preview-image">';
                }
                cardHTML += '</div>';
                cardHTML += '<input type="file" id="file-' + materia.id + '" accept="image/*" ';
                cardHTML += disabledAttr + ' ';
                cardHTML += 'onchange="uploadBoleta(\'' + materia.id + '\', this)">';
                cardHTML += '</div>';
                
                card.innerHTML = cardHTML;
                seccionDiv.appendChild(card);
            });
        }

        materiasContainer.appendChild(seccionDiv);
    }

    updateStats();
}

async function updateCalificacion(materiaId, value) {
    if (value && (value < 0 || value > 10)) {
        alert('La calificación debe estar entre 0 y 10');
        await loadUserData();
        return;
    }

    const calificacion = value ? parseFloat(value) : null;
    
    const result = await apiRequest('update-calificacion', {
        materia_id: materiaId,
        calificacion: calificacion,
        modo_edicion: modoEdicion,
        password_edicion: passwordEdicion
    });

    if (result.success) {
        await loadUserData();
    } else {
        alert(result.message);
        await loadUserData();
    }
}

async function uploadBoleta(materiaId, input) {
    const file = input.files[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
        alert('Por favor selecciona una imagen válida');
        input.value = '';
        return;
    }

    const reader = new FileReader();
    reader.onload = async function(e) {
        const result = await apiRequest('upload-boleta', {
            materia_id: materiaId,
            boleta_image: e.target.result,
            modo_edicion: modoEdicion,
            password_edicion: passwordEdicion
        });

        if (result.success) {
            await loadUserData();
        } else {
            alert(result.message);
            input.value = '';
        }
    };
    reader.readAsDataURL(file);
}

function updateStats() {
    let totalMaterias = 0;
    let completadas = 0;
    let calificaciones = [];

    for (const seccion in materiasData) {
        const materias = materiasData[seccion];
        totalMaterias += materias.length;
        
        materias.forEach(function(m) {
            if (m.calificacion !== null && m.boletaImage !== null) {
                completadas++;
            }
            if (m.calificacion !== null) {
                calificaciones.push(parseFloat(m.calificacion));
            }
        });
    }

    const promedio = calificaciones.length > 0
        ? (calificaciones.reduce(function(a, b) { return a + b; }, 0) / calificaciones.length).toFixed(1)
        : '0.0';

    const progreso = totalMaterias > 0 ? (completadas / totalMaterias) * 100 : 0;

    document.getElementById('materiasCompletadas').textContent = completadas + '/' + totalMaterias;
    document.getElementById('promedio').textContent = promedio;
    document.getElementById('progressFill').style.width = progreso + '%';
}

function toggleEditMode() {
    if (!modoEdicion) {
        const password = prompt('Ingresa la contraseña de edición:');
        if (!password) return;
        
        if (password === '1C0T0LUC41') {
            modoEdicion = true;
            passwordEdicion = password;
            alert('✅ Modo edición activado. Ahora puedes modificar las materias bloqueadas.');
            loadDashboard();
        } else {
            alert('❌ Contraseña incorrecta');
        }
    } else {
        modoEdicion = false;
        passwordEdicion = null;
        alert('🔒 Modo edición desactivado');
        loadDashboard();
    }
}

function imprimirBoletas() {
    let hayBoletas = false;
    for (const seccion in materiasData) {
        const materias = materiasData[seccion];
        if (materias.some(function(m) { return m.boletaImage !== null; })) {
            hayBoletas = true;
            break;
        }
    }

    if (!hayBoletas) {
        alert('No hay boletas cargadas para imprimir');
        return;
    }

    window.print();
}

function logout() {
    localStorage.removeItem('currentUser');
    currentUser = null;
    modoEdicion = false;
    passwordEdicion = null;
    materiasData = {};
    showScreen('loginScreen');
}
