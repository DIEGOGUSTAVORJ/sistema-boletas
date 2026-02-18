const { createClient } = require('@supabase/supabase-js');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return { statusCode: 405, body: JSON.stringify({ success: false }) };
  try {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
    const { credencial, password } = JSON.parse(event.body);
    
    const encoder = new TextEncoder();
    const hash = await crypto.subtle.digest('SHA-256', encoder.encode(password));
    const passwordHash = Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
    
    const { data: user } = await supabase.from('usuarios').select('*').eq('credencial', credencial).eq('password', passwordHash).single();
    if (!user) return { statusCode: 401, body: JSON.stringify({ success: false, message: 'Credencial o contraseña incorrecta' }) };
    
    return { statusCode: 200, body: JSON.stringify({ 
      success: true, 
      data: { id: user.id, nombre_completo: user.nombre_completo, credencial: user.credencial, especialidad: user.especialidad }
    })};
  } catch (e) {
    return { statusCode: 500, body: JSON.stringify({ success: false, message: 'Error' }) };
  }
};
