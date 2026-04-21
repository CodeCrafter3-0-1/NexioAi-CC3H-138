"use client";

import React, { useEffect } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

function GravityOrb({ pointerX, pointerY, config }) {
  const pullX = useTransform(pointerX, (value) => value * config.pullX);
  const pullY = useTransform(pointerY, (value) => value * config.pullY);

  const x = useSpring(pullX, { stiffness: 80, damping: 22, mass: 0.7 });
  const y = useSpring(pullY, { stiffness: 80, damping: 22, mass: 0.7 });

  return (
    <motion.div
      className={`pointer-events-none absolute rounded-full blur-3xl ${config.className}`}
      style={{ x, y, width: config.size, height: config.size }}
      animate={{ y: [0, -14, 0, 10, 0], opacity: [0.35, 0.55, 0.35] }}
      transition={{ duration: config.duration, repeat: Infinity, ease: "easeInOut" }}
    />
  );
}

export default function GravityField() {
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);

  useEffect(() => {
    const updatePointer = (event) => {
      const normalizedX = (event.clientX / window.innerWidth - 0.5) * 2;
      const normalizedY = (event.clientY / window.innerHeight - 0.5) * 2;
      pointerX.set(normalizedX);
      pointerY.set(normalizedY);
    };

    window.addEventListener("mousemove", updatePointer);
    return () => window.removeEventListener("mousemove", updatePointer);
  }, [pointerX, pointerY]);

  const orbs = [
    {
      size: 240,
      className: "left-[5%] top-8 bg-blue-300/20",
      pullX: 90,
      pullY: 70,
      duration: 8.2,
    },
    {
      size: 180,
      className: "right-[8%] top-20 bg-indigo-400/20",
      pullX: -65,
      pullY: 48,
      duration: 10.4,
    },
    {
      size: 150,
      className: "left-[24%] bottom-5 bg-blue-500/25",
      pullX: 40,
      pullY: -70,
      duration: 9.1,
    },
  ];

  return (
    <div className="absolute inset-0 -z-10 overflow-hidden">
      {orbs.map((orb, idx) => (
        <GravityOrb key={idx} pointerX={pointerX} pointerY={pointerY} config={orb} />
      ))}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_0%,rgba(96,165,250,0.1),transparent_40%)]" />
    </div>
  );
}
