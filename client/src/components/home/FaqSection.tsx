import React, { useState } from 'react';
import { HelpCircle, ChevronDown, ChevronUp } from 'lucide-react';

interface FaqItem {
  id: number;
  pregunta: string;
  respuesta: string;
}

export const FaqSection: React.FC = () => {
  const [openId, setOpenId] = useState<number | null>(null);

  const faqs: FaqItem[] = [
    {
      id: 1,
      pregunta: '¿Cuáles son los requisitos y edad mínima para rentar un auto?',
      respuesta: 'Para rentar necesitas tener al menos 21 años cumplidos, presentar identificación oficial vigente (INE o Pasaporte), licencia de conducir vigente y una tarjeta o garantía para el depósito reembolsable.'
    },
    {
      id: 2,
      pregunta: '¿Cómo funciona el depósito en garantía y cuándo se devuelve?',
      respuesta: 'Es una retención temporal reembolsable de $2,800 a $3,500 MXN según la unidad elegida. Al devolver el vehículo en las condiciones acordadas, se libera de inmediato.'
    },
    {
      id: 3,
      pregunta: '¿Qué coberturas incluyen los vehículos?',
      respuesta: 'Todas nuestras unidades cuentan con póliza de seguro vigente de cobertura amplia y asistencia vial 24/7. Opcionalmente puedes agregar Cobertura Total Plus en el cotizador.'
    },
    {
      id: 4,
      pregunta: '¿Cuáles son las formas de pago y cancelación?',
      respuesta: 'Aceptamos tarjetas Visa, Mastercard, American Express, transferencia SPEI y efectivo. Para proceder y confirmar tu reservación se requiere cubrir el 50% de anticipo de forma presencial en oficina Grupo Keysistem; en caso de cancelar la renta, el anticipo no es reembolsable y se pierde en su totalidad.'
    },
    {
      id: 5,
      pregunta: '¿Cómo funcionan las tarifas de 12 horas, 24 horas y horas extra?',
      respuesta: 'La tarifa oficial es de $900 MXN por 12 horas, $1,200 MXN por 24 horas y $100 MXN por cada hora extra adicional. Todos los vehículos se entregan con tanque lleno y deben devolverse igual.'
    },
  ];

  return (
    <section id="faq" className="py-20 bg-slate-50 border-t border-slate-200">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Encabezado */}
        <div className="text-center mb-10 space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-blue-50 border border-blue-200 text-blue-800 text-xs font-semibold uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Requisitos y Condiciones</span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
            Preguntas Frecuentes
          </h2>
          <p className="text-sm text-slate-600">
            Información clara antes de confirmar tu reservación.
          </p>
        </div>

        {/* Lista de Acordeones compacta */}
        <div className="space-y-3">
          {faqs.map((faq) => {
            const isOpen = openId === faq.id;

            return (
              <div
                key={faq.id}
                className="bg-white rounded-xl border border-slate-200 overflow-hidden transition-colors hover:border-blue-300"
              >
                <button
                  onClick={() => setOpenId(isOpen ? null : faq.id)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-slate-900 hover:text-blue-700 transition-colors"
                >
                  <span className="flex-1">{faq.pregunta}</span>
                  <div className="p-1 rounded-lg bg-slate-100 text-slate-600 flex-shrink-0">
                    {isOpen ? <ChevronUp className="w-4 h-4 text-blue-700" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-4 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100 pt-3">
                    {faq.respuesta}
                  </div>
                )}
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

