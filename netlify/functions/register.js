const { createClient } = require('@supabase/supabase-js');

const MATERIAS = {
  computacion: { mos: ['Internet y Tecnología Online', 'Creación de Documentos', 'Presentaciones de Alto Impacto', 
    'Hoja de Cálculo Electrónica', 'Ensamble de Computadoras y Mantenimiento', 'Animación Básica', 
    'Introducción a Base de Datos', 'Diseño y Dibujo Digital', 'Edición de Imágenes Digitales', 'Community Manager'],
    diseno: [], desarrollo: [], asistente: [] },
  ingles: { ingles: [] }
};

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ success: false }) };
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
    const { nombre_completo, credencial, especialidad, password } = JSON.parse(event.body);
    
    const { data: exist } = await supabase.from('usuarios').select('id').eq('credencial', credencial).single();
    if (exist) return { statusCode: 400, body: JSON.stringify({ success: false, message: 'Credencial ya registrada' }) };
    
    const encoder = new TextEncoder();
    const hash = await crypto.subtle.digest('SHA-256', encoder.encode(password));
    const passwordHash = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
    
    const { data: user, error: ue } = await supabase.from('usuarios')
      .insert([{ nombre_completo, credencial, especialidad, password: passwordHash }]).select().single();
    if (ue) throw ue;
    
    const mats = MATERIAS[especialidad];
    const toInsert = [];
    for (const [sec, list] of Object.entries(mats)) {
      for (const mat of list) toInsert.push({ usuario_id: user.id, seccion: sec, nombre_materia: mat });
    }
    if (toInsert.length > 0) await supabase.from('materias').insert(toInsert);
    
    return { statusCode: 200, body: JSON.stringify({ success: true, message: 'Registro exitoso' }) };
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ success: false, message: e.message }) };
  }
};
