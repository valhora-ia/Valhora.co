import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import hand from "@/assets/valhora-hand.webp";

export default function HeroScene() {
  const reduced = useReducedMotion();
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 90, damping: 24 });
  const y = useSpring(pointerY, { stiffness: 90, damping: 24 });
  const rotateY = useTransform(x, [-1, 1], [-5, 5]);
  const rotateX = useTransform(y, [-1, 1], [3, -3]);
  const lightX = useTransform(x, [-1, 1], [-75, 75]);
  const lightY = useTransform(y, [-1, 1], [-45, 45]);

  function followPointer(event: React.PointerEvent<HTMLDivElement>) {
    if (reduced || event.pointerType === "touch") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointerX.set(((event.clientX - rect.left) / rect.width - 0.5) * 2);
    pointerY.set(((event.clientY - rect.top) / rect.height - 0.5) * 2);
  }

  return (
    <div
      className="vh-hero-art vh-hero-scene"
      onPointerMove={followPointer}
      onPointerLeave={() => {
        pointerX.set(0);
        pointerY.set(0);
      }}
    >
      <div className="vh-orbit vh-orbit-one" aria-hidden="true" />
      <div className="vh-orbit vh-orbit-two" aria-hidden="true" />
      <motion.div
        className="vh-scene-light"
        style={reduced ? undefined : { x: lightX, y: lightY }}
        aria-hidden="true"
      />
      <motion.div
        className="vh-scene-object"
        style={reduced ? undefined : { rotateX, rotateY }}
      >
        <img
          className="vh-hand"
          src={hand}
          width="1110"
          height="1200"
          alt="El símbolo de Valhora en violeta y azul, suspendido sobre una mano robótica"
        />
      </motion.div>
    </div>
  );
}
