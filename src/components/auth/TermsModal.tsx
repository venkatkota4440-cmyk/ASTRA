import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { AuthStrings } from '../../i18n/authTranslations';

interface TermsModalProps {
  open: boolean;
  onClose: () => void;
  strings: AuthStrings['termsModal'];
}

export function TermsModal({ open, onClose, strings }: TermsModalProps) {
  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#14231A]/50 backdrop-blur-[2px]"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="terms-modal-title"
        >
          <motion.div
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-[#FFFFFF] border border-[#E8EAE3] rounded-xl p-6 sm:p-7 space-y-5 shadow-xl shadow-[#14231A]/10"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[#E8EAE3] pb-4">
              <h2
                id="terms-modal-title"
                className="font-display text-xl font-semibold text-[#202820]"
              >
                {strings.title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label={strings.close}
                className="min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center text-[#565E55] hover:bg-[#F8F8F4] hover:text-[#202820] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-sm text-[#565E55] leading-relaxed">
              <section className="space-y-1">
                <h3 className="font-semibold text-[#234B36]">
                  {strings.termsHeading}
                </h3>
                <p>{strings.termsBody}</p>
              </section>

              <section className="space-y-1 border-t border-[#E8EAE3] pt-4">
                <h3 className="font-semibold text-[#234B36]">
                  {strings.privacyHeading}
                </h3>
                <p>{strings.privacyBody}</p>
              </section>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-5 py-2 bg-[#234B36] text-white text-sm font-medium rounded-lg hover:bg-[#1B3B2A] cursor-pointer transition-colors"
              >
                {strings.close}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
