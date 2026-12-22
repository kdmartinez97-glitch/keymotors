import React, { useState } from 'react';
import { 
  Phone, 
  Mail, 
  MapPin, 
  Clock, 
  MessageSquare, 
  Send, 
  CheckCircle2, 
  MessageCircle, 
  ExternalLink 
} from 'lucide-react';
import Swal from 'sweetalert2';

export const ContactSection: React.FC = () => {
  const [formData, setFormData] = useState({
    nombre: '',
    email: '',
    telefono: '',
    asunto: 'Cotización Personalizada',
    mensaje: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    setTimeout(() => {
      setIsSubmitting(false);
      Swal.fire({
        icon: 'success',
        title: '¡Mensaje Enviado con Éxito!',
        text: 'Hemos recibido tu consulta. Un ejecutivo de movilidad de KEYMOTORS se pondrá en contacto contigo en breve.',
        background: '#0B1736',
        color: '#FFFFFF',
        confirmButtonColor: '#0066FF'
      });
      setFormData({
        nombre: '',
        email: '',
        telefono: '',
        asunto: 'Cotización Personalizada',
        mensaje: '',
      });
    }, 700);
  };

  return (
    <section id="contacto" className="py-20 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Encabezado */}
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold uppercase tracking-wider">
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Atención Directa</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Contacto y Reservaciones
          </h2>
          <p className="text-sm text-slate-600">
            ¿Requieres un paquete corporativo, renta prolongada o atención personalizada? Escríbenos o comunícate directo.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Tarjeta de Información & Ubicación */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-slate-50 rounded-2xl p-7 border border-slate-200 space-y-5">
              <h3 className="text-lg font-bold text-slate-900">Canales Directos</h3>
              
              <div className="space-y-4 text-xs sm:text-sm text-slate-700">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 border border-blue-100 flex items-center justify-center flex-shrink-0">
                    <Phone className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 uppercase font-semibold">Teléfono</p>
                    <p className="font-bold text-slate-900 text-base">+52 1 773 104 6414</p>
                    <p className="text-[11px] text-slate-500">Atención directa y entregas programadas</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100 flex items-center justify-center flex-shrink-0">
                    <MessageCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 uppercase font-semibold">WhatsApp</p>
                    <a 
                      href="https://wa.me/5217731046414" 
                      target="_blank" 
                      rel="noreferrer"
                      className="font-bold text-emerald-700 text-base hover:underline flex items-center gap-1"
                    >
                      <span>+52 1 773 104 6414</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                    <p className="text-[11px] text-slate-500">Respuesta rápida en horario laboral</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-slate-200/70 text-slate-700 flex items-center justify-center flex-shrink-0">
                    <Mail className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 uppercase font-semibold">Correo Electrónico</p>
                    <p className="font-bold text-slate-900 text-base">contacto@keymotors.mx</p>
                    <p className="text-[11px] text-slate-500">Cotizaciones y facturación</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 border border-amber-100 flex items-center justify-center flex-shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 uppercase font-semibold">Horario</p>
                    <p className="font-bold text-slate-900">Lunes a Domingo: 07:00 a 23:00 hrs</p>
                    <p className="text-[11px] text-slate-500">Entregas programadas previa cita</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 border border-rose-100 flex items-center justify-center flex-shrink-0">
                    <MapPin className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 uppercase font-semibold">Oficina Central</p>
                    <p className="font-bold text-slate-900">Grupo Keysistem, 42950, Centro, 42950 Tlaxcoapan, Hgo.</p>
                    <p className="text-[11px] text-slate-500">Tlaxcoapan, Hidalgo y zona metropolitana</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 rounded-2xl p-6 border border-slate-800 flex items-center justify-between gap-4 text-white">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-700 text-white flex items-center justify-center flex-shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="font-bold text-sm">Ubicación Central</h4>
                  <p className="text-xs text-slate-300">Grupo Keysistem · Centro, Tlaxcoapan, Hgo.</p>
                </div>
              </div>
              <a
                href="https://www.google.com/maps/search/?api=1&query=Grupo+Keysistem,+42950,+Centro,+42950+Tlaxcoapan,+Hgo."
                target="_blank"
                rel="noreferrer"
                className="px-3.5 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold flex items-center gap-1.5 transition-colors flex-shrink-0"
              >
                <span>Ver Mapa</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Formulario de Contacto */}
          <div className="lg:col-span-7 bg-slate-50 rounded-2xl p-7 sm:p-9 border border-slate-200">
            <h3 className="text-xl font-bold text-slate-900 mb-1.5">Envíanos un Mensaje</h3>
            <p className="text-xs sm:text-sm text-slate-600 mb-6">
              Completa el formulario y te enviaremos una propuesta formal a la brevedad.
            </p>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1.5">Nombre Completo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ej. Roberto Sánchez Gómez"
                    value={formData.nombre}
                    onChange={(e) => setFormData({ ...formData, nombre: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="text-slate-700 font-semibold block mb-1.5">Correo Electrónico *</label>
                  <input
                    type="email"
                    required
                    placeholder="tucorreo@empresa.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-700"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-slate-700 font-semibold block mb-1.5">Teléfono o WhatsApp *</label>
                  <input
                    type="tel"
                    required
                    placeholder="+52 1 773 104 6414"
                    value={formData.telefono}
                    onChange={(e) => setFormData({ ...formData, telefono: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-700"
                  />
                </div>

                <div>
                  <label className="text-slate-700 font-semibold block mb-1.5">Motivo del Contacto</label>
                  <select
                    value={formData.asunto}
                    onChange={(e) => setFormData({ ...formData, asunto: e.target.value })}
                    className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 focus:outline-none focus:border-blue-700"
                  >
                    <option value="Cotización Personalizada">Cotización Personalizada</option>
                    <option value="Convenio Corporativo Empresarial">Convenio Corporativo Empresarial</option>
                    <option value="Renta para Evento o Viaje Especial">Renta para Evento o Viaje Especial</option>
                    <option value="Renta Prolongada / Renting">Renta Prolongada / Mensual</option>
                    <option value="Atención a Clientes">Dudas y Atención al Cliente</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-700 font-semibold block mb-1.5">Mensaje o Detalles *</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Detalla fechas tentativas, modelo de auto de interés o requerimientos específicos..."
                  value={formData.mensaje}
                  onChange={(e) => setFormData({ ...formData, mensaje: e.target.value })}
                  className="w-full bg-white border border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-blue-700"
                ></textarea>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>Tus datos están protegidos bajo nuestro Aviso de Privacidad.</span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 bg-blue-700 hover:bg-blue-800 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
              >
                {isSubmitting ? (
                  <span>Enviando mensaje...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Enviar Solicitud de Información</span>
                  </>
                )}
              </button>

            </form>
          </div>

        </div>

      </div>
    </section>
  );
};

