import { FaWhatsapp } from 'react-icons/fa';

export default function WhatsAppButton() {
  const phone = import.meta.env.VITE_WHATSAPP_NUMBER || '8801700000000';
  const text = encodeURIComponent('Hello TicTech Support, I need help with an electronics product.');
  const href = `https://wa.me/${phone}?text=${text}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      title="Chat with TicTech Support on WhatsApp"
      className="fixed bottom-16 left-3 z-30 flex items-center gap-1.5 rounded-full border border-emerald-700 bg-emerald-600 px-3 py-2 text-xs font-semibold text-white shadow-md transition-transform duration-150 hover:scale-105 hover:bg-emerald-700 md:bottom-4 md:left-4"
    >
      <FaWhatsapp className="h-4 w-4" />
      <span className="hidden sm:inline">Live Support</span>
    </a>
  );
}
