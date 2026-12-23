/** El dispositivo pide reducir el movimiento: los menús y el carrito aparecen y se van sin animación. */
export const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
