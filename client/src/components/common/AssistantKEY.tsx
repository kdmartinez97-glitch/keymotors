import React, { useState, useRef, useEffect } from 'react';
import { Bot, X, Send, Sparkles, User, ArrowRight, Phone, CheckCircle2 } from 'lucide-react';
import { useVehicleStore } from '../../store/useVehicleStore';

interface Message {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  quickReplies?: string[];
  vehicleRecommendation?: boolean;
}

export const AssistantKEY: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const { vehicles } = useVehicleStore();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'bot',
      text: '¡Hola! Soy KEY, tu asistente inteligente de movilidad de KEYMOTORS. ¿En qué puedo asistirte hoy para que tengas la mejor experiencia de renta?',
      quickReplies: [
        '¿Cuáles son los requisitos para rentar?',
        '¿Cuáles son las tarifas de 12 y 24 horas?',
        'Recomiéndame un auto familiar / SUV',
        '¿Cuáles son las políticas de depósito?',
        'Hablar con un asesor humano'
      ]
    }
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const handleSendMessage = (textToSend?: string) => {
    const userText = textToSend || input;
    if (!userText.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: userText
    };

    setMessages(prev => [...prev, userMessage]);
    if (!textToSend) setInput('');

    // Analizar la intención del usuario con base de conocimiento empresarial real
    setTimeout(() => {
      const response = processBotResponse(userText.toLowerCase());
      setMessages(prev => [...prev, response]);
    }, 450);
  };

  const processBotResponse = (query: string): Message => {
    const id = (Date.now() + 1).toString();

    // 1. Requisitos para rentar
    if (query.includes('requisito') || query.includes('edad') || query.includes('licencia') || query.includes('document')) {
      return {
        id,
        sender: 'bot',
        text: 'Los requisitos oficiales para rentar con KEYMOTORS son muy sencillos:\n\n1. Edad mínima: 21 años cumplidos.\n2. Licencia de conducir vigente (nacional o internacional).\n3. Identificación oficial (INE o Pasaporte vigente).\n4. Tarjeta de crédito para el depósito en garantía.',
        quickReplies: ['¿Cuánto es el depósito?', '¿Cuáles son las tarifas de 12 y 24 horas?', 'Ver autos disponibles']
      };
    }

    // 2. Tarifas oficiales 12h / 24h / hora extra
    if (query.includes('tarifa') || query.includes('precio') || query.includes('hora') || query.includes('costo')) {
      return {
        id,
        sender: 'bot',
        text: 'Nuestras tarifas oficiales en todas las unidades Nissan son:\n\n• 12 horas: $900 MXN\n• 24 horas: $1,200 MXN\n• Hora extra adicional: +$100 MXN\n\nTodos los vehículos se entregan con tanque lleno (Full-to-Full) y seguro amplio vigente.',
        quickReplies: ['Ver autos disponibles', '¿Cuáles son los requisitos?', 'Cotizar ahora']
      };
    }

    // 3. Depósito y garantías
    if (query.includes('deposito') || query.includes('garantia') || query.includes('fianza') || query.includes('tarjeta')) {
      return {
        id,
        sender: 'bot',
        text: 'El depósito en garantía se retiene temporalmente en tu tarjeta de crédito al momento del Check-in y se libera inmediatamente tras la inspección de devolución (Check-out):\n\n• Sedanes: $5,000 MXN\n• SUVs: $7,500 MXN\n• Alta Gama / Deportivos: $10,000 MXN\n\nTodos nuestros autos cuentan con seguro de cobertura amplia para tu total tranquilidad.',
        quickReplies: ['¿Cómo son los seguros?', 'Ver requisitos', 'Cotizar ahora']
      };
    }

    // 4. Recomendación de auto / Flotilla
    if (query.includes('recomiend') || query.includes('familiar') || query.includes('suv') || query.includes('sedan') || query.includes('deportiv') || query.includes('auto')) {
      const availableCars = vehicles.slice(0, 3);
      const carsText = availableCars.map(c => `• ${c.marca} ${c.modelo} (${c.anio}): $900 MXN (12 hrs) / $1,200 MXN (24 hrs) · Hora extra +$100 MXN`).join('\n');
      return {
        id,
        sender: 'bot',
        text: `Contamos con una flotilla premium impecable. Estas son algunas de nuestras mejores opciones:\n\n${carsText}\n\nTodos cuentan con aire acondicionado, tecnología bluetooth/CarPlay y seguro integral.`,
        quickReplies: ['Explorar flotilla completa', 'Comparar 2 autos', 'Ir al Cotizador'],
        vehicleRecommendation: true
      };
    }

    // 5. Contactar con humano
    if (query.includes('humano') || query.includes('asesor') || query.includes('telefono') || query.includes('hablar') || query.includes('whatsapp')) {
      return {
        id,
        sender: 'bot',
        text: 'Con mucho gusto te conecto con uno de nuestros ejecutivos de movilidad personalizada:\n\n📞 Teléfono directo: +52 1 773 104 6414\n💬 WhatsApp oficial: +52 1 773 104 6414\n✉️ Correo: contacto@keymotors.mx\n📍 Ubicación: Grupo Keysistem, 42950, Centro, 42950 Tlaxcoapan, Hgo.\n\nNuestro equipo está disponible en oficina y vía telefónica.',
        quickReplies: ['Escribir por WhatsApp', 'Ver horarios de oficina', 'Preguntas Frecuentes']
      };
    }

    // 6. Políticas de cancelación
    if (query.includes('cancel') || query.includes('devolucion') || query.includes('cambio')) {
      return {
        id,
        sender: 'bot',
        text: 'Nuestra política de anticipo y cancelación es la siguiente:\n\n• Para proceder y apartar tu unidad se requiere cubrir el 50% de anticipo de forma presencial en oficina.\n• El 50% restante se liquida al momento de la entrega del vehículo.\n• En caso de cancelar la renta, el anticipo no es reembolsable y se pierde en su totalidad.',
        quickReplies: ['Ver requisitos', '¿Qué formas de pago aceptan?', 'Cotizar']
      };
    }

    // 7. Formas de pago
    if (query.includes('pago') || query.includes('efectivo') || query.includes('transferencia')) {
      return {
        id,
        sender: 'bot',
        text: 'Aceptamos múltiples métodos de pago seguros:\n\n• Tarjetas de crédito y débito Visa, Mastercard y American Express.\n• Transferencia electrónica SPEI.\n• Pago en ventanilla o sucursal.\n• Facturación fiscal electrónica inmediata.',
        quickReplies: ['¿Cuáles son los requisitos?', 'Cotizar ahora']
      };
    }

    // Respuesta por defecto con derivación a humano
    return {
      id,
      sender: 'bot',
      text: 'Entiendo tu consulta. Para brindarte una respuesta exacta con información personalizada de tu caso, te sugiero comunicarte directamente con nuestro asesor de guardia:',
      quickReplies: ['Contactar por WhatsApp', 'Ver requisitos para rentar', 'Ver catálogo de flotilla']
    };
  };

  const handleQuickReply = (reply: string) => {
    if (reply === 'Escribir por WhatsApp' || reply === 'Contactar por WhatsApp') {
      window.open('https://wa.me/5217731046414?text=Hola,%20solicito%20asistencia%20personalizada%20con%20un%20asesor.', '_blank');
      return;
    }
    if (reply === 'Explorar flotilla completa' || reply === 'Ver autos disponibles' || reply === 'Ver catálogo de flotilla') {
      const el = document.getElementById('flotilla');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      setIsOpen(false);
      return;
    }
    if (reply === 'Ir al Cotizador' || reply === 'Cotizar ahora') {
      const el = document.getElementById('cotizador');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
      setIsOpen(false);
      return;
    }
    handleSendMessage(reply);
  };

  return (
    <div className="fixed bottom-6 left-6 z-40 flex flex-col items-start">
      {/* Ventana del Asistente KEY */}
      {isOpen && (
        <div className="mb-3 w-88 sm:w-96 max-w-[calc(100vw-2rem)] h-[520px] glass-panel bg-navy-900/95 border border-electric/40 rounded-3xl shadow-glow-lg flex flex-col overflow-hidden animate-slide-up">
          
          {/* Header del Chatbot */}
          <div className="p-4 bg-gradient-to-r from-navy-800 to-navy-900 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-electric-600 via-electric to-electric-glow flex items-center justify-center text-white shadow-glow">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-bold text-white tracking-wide">Asistente KEY</h4>
                  <span className="px-1.5 py-0.2 text-[9px] bg-electric/20 text-electric-glow font-bold rounded-md border border-electric/30">
                    AI
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  KEYMOTORS Smart Help
                </p>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Cuerpo de Mensajes */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex gap-2.5 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.sender === 'bot' && (
                  <div className="w-7 h-7 rounded-lg bg-electric/20 text-electric border border-electric/30 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <Bot className="w-3.5 h-3.5" />
                  </div>
                )}

                <div
                  className={`max-w-[82%] rounded-2xl p-3.5 leading-relaxed whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-electric text-white font-medium rounded-tr-none shadow-glow'
                      : 'bg-navy-800/80 text-slate-200 border border-white/10 rounded-tl-none'
                  }`}
                >
                  {msg.text}

                  {/* Sugerencias Rápidas */}
                  {msg.quickReplies && msg.quickReplies.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-white/10 flex flex-wrap gap-1.5">
                      {msg.quickReplies.map((reply, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleQuickReply(reply)}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 hover:bg-electric/20 hover:border-electric/50 text-slate-300 hover:text-white border border-white/10 transition-all text-left"
                        >
                          {reply}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {msg.sender === 'user' && (
                  <div className="w-7 h-7 rounded-lg bg-white/10 text-white flex items-center justify-center flex-shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {/* Input para escribir al bot */}
          <div className="p-3 bg-navy-950 border-t border-white/10 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Pregúntale a KEY sobre autos, tarifas o renta..."
              className="flex-1 bg-navy-900 border border-white/10 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-electric"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={!input.trim()}
              className="p-2.5 rounded-xl bg-electric hover:bg-electric-glow text-white disabled:opacity-40 transition-all shadow-glow"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Botón Flotante de Activación */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Asistente Virtual KEY"
        className="group relative flex items-center gap-3 px-4 py-3 rounded-2xl bg-gradient-to-r from-electric-600 via-electric to-electric-glow text-white shadow-glow hover:scale-105 transition-all duration-300"
      >
        <div className="relative">
          <Bot className="w-6 h-6 animate-pulse" />
          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-navy-950"></span>
        </div>
        <div className="text-left hidden sm:block">
          <p className="text-xs font-bold leading-tight flex items-center gap-1">
            <span>Asistente KEY</span>
            <Sparkles className="w-3 h-3 text-amber-300" />
          </p>
          <p className="text-[10px] text-electric-100 font-medium">Asesoría de Renta 24/7</p>
        </div>
      </button>
    </div>
  );
};

