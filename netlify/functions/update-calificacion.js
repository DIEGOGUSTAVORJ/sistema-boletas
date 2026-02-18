const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ success: false }) };
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
    const { materia_id, calificacion, modo_edicion, password_edicion } = JSON.parse(event.body);
    
    const modoOk = modo_edicion && password_edicion === '1C0T0LUC41';
    
    const { data: mat } = await supabase.from('materias').select('*').eq('id', materia_id).single();
    if (!mat) return { statusCode: 404, body: JSON.stringify({ success: false, message: 'No encontrada' }) };
    if (mat.bloqueado && !modoOk) return { statusCode: 403, body: JSON.stringify({ success: false, message: 'Bloqueada' }) };
    
    const bloq = (calificacion !== null && mat.boleta_imagen !== null && !modoOk);
    
    await supabase.from('materias').update({ calificacion, bloqueado: bloq || mat.bloqueado }).eq('id', materia_id);
    
    return { statusCode: 200, body: JSON.stringify({ success: true, data: { bloqueado: bloq }})};
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ success: false }) };
  }
};
