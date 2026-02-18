const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ success: false }) };
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
    const { usuario_id } = JSON.parse(event.body);
    
    const { data: user } = await supabase.from('usuarios').select('id,nombre_completo,credencial,especialidad').eq('id', usuario_id).single();
    if (!user) return { statusCode: 404, body: JSON.stringify({ success: false }) };
    
    const { data: mats } = await supabase.from('materias').select('*').eq('usuario_id', usuario_id).order('seccion').order('id');
    
    const porSec = {};
    mats.forEach(m => {
      if (!porSec[m.seccion]) porSec[m.seccion] = [];
      porSec[m.seccion].push({ id: m.id, nombre: m.nombre_materia, calificacion: m.calificacion, 
        boletaImage: m.boleta_imagen, bloqueado: m.bloqueado });
    });
    
    return { statusCode: 200, body: JSON.stringify({ success: true, data: { usuario: user, materias: porSec }})};
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ success: false }) };
  }
};
