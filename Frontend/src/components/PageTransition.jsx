"use client";

// Technology: Framer Motion Page Transition Wrapper
import { motion } from "framer-motion";

/**
 * Shared Framer Motion page entrance wrapper used across VitaBridge portals.
 */
export function PageTransition({ children }) {
  return (
    <motion.div
      className="vb-page-transition"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
