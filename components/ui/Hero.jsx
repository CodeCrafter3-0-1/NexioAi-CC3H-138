"use client";

import React from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import GravityField from "@/components/ui/gravity-field";

const heroStats = [
  { label: "Career Paths", value: "50+" },
  { label: "Interview Qs", value: "1000+" },
  { label: "Support", value: "24/7" },
];

const HeroSection = () => {
  const bannerRef = React.useRef(null);
  const { scrollYProgress } = useScroll({
    target: bannerRef,
    offset: ["start end", "end start"],
  });

  const imageY = useTransform(scrollYProgress, [0, 1], [45, -40]);
  const imageScale = useTransform(scrollYProgress, [0, 0.55, 1], [0.94, 1.02, 1.08]);

  return (
    <section className="relative overflow-hidden px-4 pb-10 pt-32 md:pt-40">
      <GravityField />

      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_18%,rgba(96,165,250,0.22),transparent_34%),radial-gradient(circle_at_90%_12%,rgba(45,212,191,0.16),transparent_34%)]" />

      <div className="container relative mx-auto grid items-center gap-10 lg:grid-cols-[1.05fr_1fr]">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          className="space-y-7"
        >
          <motion.div
            animate={{ y: [0, -3, 0] }}
            transition={{ duration: 4.4, repeat: Infinity, ease: "easeInOut" }}
            className="inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-300/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-blue-500 dark:text-blue-100"
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Career Operating System
          </motion.div>

          <div className="space-y-4">
            <h1 className="text-4xl font-black leading-[1.06] text-foreground md:text-6xl xl:text-7xl">
              Build. Practice.
              <span className="gradient-title block">Get Hired Faster.</span>
            </h1>
            <p className="max-w-xl text-base text-muted-foreground md:text-lg">
              One platform for insights, resumes, cover letters, and interview preparation so your entire job strategy works as one system.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href="/dashboard">
              <Button
                size="lg"
                className="h-11 rounded-xl bg-blue-400 px-7 font-semibold text-slate-950 shadow-xl shadow-blue-700/30 transition-all hover:-translate-y-0.5 hover:bg-blue-300"
              >
                Launch Dashboard
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/interview">
              <Button
                size="lg"
                variant="outline"
                className="h-11 rounded-xl border-border/80 bg-background/70 px-7 text-foreground hover:bg-accent/70"
              >
                Practice Interview
              </Button>
            </Link>
          </div>

          <div className="grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-3">
            {heroStats.map((item, idx) => (
              <motion.div
                key={idx}
                whileHover={{ y: -4, scale: 1.02 }}
                className="rounded-xl border border-border/70 bg-card/90 px-4 py-3"
              >
                <p className="text-xl font-bold text-blue-500 dark:text-blue-300">{item.value}</p>
                <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{item.label}</p>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <motion.div
          ref={bannerRef}
          initial={{ opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, delay: 0.12, ease: "easeOut" }}
          className="relative"
        >
          <motion.div
            style={{ y: imageY, scale: imageScale }}
            whileHover={{ y: -6, rotateX: 2, scale: 1.01 }}
            transition={{ type: "spring", stiffness: 170, damping: 22 }}
            className="rounded-3xl border border-border/70 bg-gradient-to-b from-background/80 to-card/90 p-3 shadow-2xl shadow-blue-900/20"
          >
            <Image
              src="/banner.jpeg"
              width={1280}
              height={720}
              alt="Dashboard Preview"
              className="rounded-2xl border border-border/80"
              priority
            />
          </motion.div>

          <motion.div
            animate={{ y: [0, -7, 0] }}
            transition={{ duration: 5.2, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -left-3 top-8 hidden rounded-xl border border-border/70 bg-background/85 px-4 py-3 shadow-lg backdrop-blur md:block"
          >
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">Live Progress</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-foreground">
              <TrendingUp className="h-4 w-4 text-emerald-300" />
              Interview score improving
            </p>
          </motion.div>

          <motion.div
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -bottom-2 right-2 hidden rounded-xl border border-border/70 bg-background/85 px-4 py-3 shadow-lg backdrop-blur md:block"
          >
            <p className="text-xs uppercase tracking-[0.16em] text-muted-foreground">ATS Quality</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-semibold text-foreground">
              <CheckCircle2 className="h-4 w-4 text-blue-300" />
              Resume optimized
            </p>
          </motion.div>
        </motion.div>
      </div>

      <div className="container mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-3 text-sm text-foreground/90 md:grid-cols-3">
        <motion.div whileHover={{ y: -4, scale: 1.02 }} className="flex items-center justify-center gap-2 rounded-lg border border-border/70 bg-card/85 px-4 py-3">
          <CheckCircle2 className="h-4 w-4 text-blue-300" />
          ATS-optimized resume support
        </motion.div>
        <motion.div whileHover={{ y: -4, scale: 1.02 }} className="flex items-center justify-center gap-2 rounded-lg border border-border/70 bg-card/85 px-4 py-3">
          <ShieldCheck className="h-4 w-4 text-blue-300" />
          Structured interview practice
        </motion.div>
        <motion.div whileHover={{ y: -4, scale: 1.02 }} className="flex items-center justify-center gap-2 rounded-lg border border-border/70 bg-card/85 px-4 py-3">
          <Sparkles className="h-4 w-4 text-blue-300" />
          Personalized growth plans
        </motion.div>
      </div>
    </section>
  );
};

export default HeroSection;
