"use client";

import React from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import CountUp from "react-countup";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Compass,
  FileText,
  Gauge,
  GraduationCap,
  LayoutDashboard,
  Lock,
  PenBox,
  Sparkles,
  Star,
  Wand2,
} from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import HeroSection from "@/components/ui/Hero";
import HomeScrollProgress from "@/components/ui/home-scroll-progress";
import LandingChatbot from "@/components/ui/landing-chatbot";
import { features } from "@/data/features";
import { faqs } from "@/data/faqs";
import { howItWorks } from "@/data/howItWorks";

const sectionReveal = {
  hidden: { opacity: 0, y: 36 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.72, ease: "easeOut", staggerChildren: 0.09 },
  },
};

const childReveal = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } },
};

const platformHighlights = [
  {
    icon: <LayoutDashboard className="h-5 w-5 text-blue-500" />,
    title: "Industry Insights Dashboard",
    description: "Track salary trends, role demand, and market direction for better decisions.",
  },
  {
    icon: <FileText className="h-5 w-5 text-blue-500" />,
    title: "AI Resume Builder",
    description: "Generate ATS-ready resumes with structured content and polished formatting.",
  },
  {
    icon: <GraduationCap className="h-5 w-5 text-blue-500" />,
    title: "Interview Preparation",
    description: "Practice role-specific questions and improve with detailed feedback loops.",
  },
];

const uxFeatures = [
  {
    icon: <Wand2 className="h-5 w-5 text-blue-500" />,
    title: "Smart Guided Journey",
    description: "From profile setup to interview prep, each step is structured so users don’t get stuck.",
  },
  {
    icon: <Gauge className="h-5 w-5 text-blue-500" />,
    title: "Clear Progress Tracking",
    description: "Users always know what is completed, what is pending, and what to do next.",
  },
  {
    icon: <Lock className="h-5 w-5 text-blue-500" />,
    title: "Personalized & Secure",
    description: "Career suggestions stay personalized to the user profile while account data remains protected.",
  },
  {
    icon: <Activity className="h-5 w-5 text-blue-500" />,
    title: "Fast, Smooth Experience",
    description: "Faster interactions and cleaner components make the app feel polished on every screen.",
  },
];

const featureGraphics = [
  { dot: "bg-blue-400", line: "bg-blue-400/50" },
  { dot: "bg-indigo-400", line: "bg-indigo-400/50" },
  { dot: "bg-sky-400", line: "bg-sky-400/50" },
  { dot: "bg-cyan-400", line: "bg-cyan-400/50" },
];

const successStories = [
  {
    name: "Ananya",
    role: "Frontend Engineer",
    result: "Offer in 5 weeks",
    quote: "I reworked my resume and practiced interviews in one flow. My callbacks doubled.",
  },
  {
    name: "Rohan",
    role: "Data Analyst",
    result: "3 final rounds",
    quote: "The structured prep made me more confident and gave me sharper examples to use in interviews.",
  },
  {
    name: "Neha",
    role: "Product Designer",
    result: "Portfolio + job switch",
    quote: "The assistant helped me shape stronger narratives for my work and applications.",
  },
];

export default function Home() {
  const { scrollYProgress } = useScroll();
  const orbYOffset = useTransform(scrollYProgress, [0, 1], [0, 180]);

  const homeSections = [
    { id: "features", label: "Features" },
    { id: "stats", label: "Stats" },
    { id: "ux", label: "UX" },
    { id: "platform", label: "Platform" },
    { id: "workflow", label: "Workflow" },
    { id: "stories", label: "Stories" },
    { id: "faq", label: "Q&A" },
    { id: "start", label: "Get Started" },
  ];

  return (
    <div className="relative overflow-hidden text-foreground">
      <motion.div
        className="fixed left-0 right-0 top-0 z-[60] h-1 origin-left bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-300"
        style={{ scaleX: scrollYProgress }}
      />
      <motion.div
        style={{ y: orbYOffset }}
        className="pointer-events-none absolute -left-20 top-80 h-56 w-56 rounded-full bg-blue-400/10 blur-3xl"
      />
      <motion.div
        animate={{ y: [0, -18, 0], x: [0, 12, 0] }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="pointer-events-none absolute right-10 top-[34rem] h-44 w-44 rounded-full bg-cyan-400/10 blur-3xl"
      />
      <HomeScrollProgress sections={homeSections} />
      <HeroSection />

      <motion.section
        id="features"
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="py-20"
      >
        <div className="container mx-auto px-6">
          <div className="rounded-3xl border border-border/70 bg-gradient-to-b from-background/90 to-background/70 p-6 md:p-8">
            <motion.div variants={childReveal} className="mb-12 text-center">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-400/30 bg-blue-400/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-500 dark:text-blue-100">
                <Sparkles className="h-3.5 w-3.5" />
                Core Feature Stack
              </p>
              <h2 className="text-3xl font-black md:text-5xl">Built Like A Career Command Center</h2>
            </motion.div>

            <div className="grid gap-6 md:grid-cols-2">
              {features.map((feature, index) => (
                <motion.div
                  key={index}
                  variants={childReveal}
                  initial={{ opacity: 0, y: 20, scale: 0.98 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.25 }}
                  whileHover={{ y: -8, rotateX: 4, rotateY: -3 }}
                  transition={{ type: "spring", stiffness: 180, damping: 20 }}
                >
                  <Card className="group h-full overflow-hidden border-border bg-card/90 transition-all duration-300 hover:border-blue-300/40 hover:shadow-2xl hover:shadow-blue-900/20">
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_14%_15%,rgba(96,165,250,0.18),transparent_36%)] opacity-0 transition group-hover:opacity-100" />
                    <CardContent className="relative flex h-full flex-col justify-between space-y-6 p-6">
                      <div className="flex items-center gap-3 rounded-lg border border-border/80 bg-background/60 px-3 py-2">
                        <div className="inline-flex w-fit rounded-lg border border-blue-300/30 bg-blue-300/15 p-2">
                          {feature.icon}
                        </div>
                        <div className="flex-1 space-y-1.5">
                          <div className={`h-1.5 w-2/3 rounded-full ${featureGraphics[index].line}`} />
                          <div className="h-1.5 w-full rounded-full bg-border/70" />
                        </div>
                        <span className={`h-2.5 w-2.5 rounded-full ${featureGraphics[index].dot}`} />
                      </div>
                      <div className="space-y-3">
                        <h3 className="text-xl font-semibold text-foreground">{feature.title}</h3>
                        <p className="text-sm leading-7 text-muted-foreground">{feature.description}</p>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        id="stats"
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        viewport={{ once: true }}
        className="py-14"
      >
        <div className="container mx-auto px-6">
          <div className="grid grid-cols-2 gap-4 rounded-3xl border border-border/70 bg-gradient-to-r from-background/90 to-background/70 p-6 md:grid-cols-4 md:gap-6">
            <Stat number={50} suffix="+" label="Industries Covered" />
            <Stat number={1000} suffix="+" label="Interview Questions" />
            <Stat number={95} suffix="%" label="Success Rate" />
            <Stat number={24} suffix="/7" label="AI Support" />
          </div>
        </div>
      </motion.section>

      <motion.section
        id="ux"
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="py-20"
      >
        <div className="container mx-auto px-6">
          <div className="rounded-3xl border border-border/70 bg-gradient-to-b from-blue-500/[0.06] via-background/85 to-background/75 p-6 md:p-8">
            <motion.h2 variants={childReveal} className="mb-3 text-center text-3xl font-black md:text-5xl">
              Designed For Real Career Results
            </motion.h2>
            <motion.p variants={childReveal} className="mx-auto mb-10 max-w-3xl text-center text-muted-foreground">
              Every interaction is optimized to help users move faster from preparation to real job outcomes.
            </motion.p>

            <div className="relative mx-auto max-w-5xl space-y-4">
              <motion.div
                className="absolute bottom-2 left-5 top-2 hidden w-px origin-top bg-border md:block"
                initial={{ scaleY: 0 }}
                whileInView={{ scaleY: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 1.1, ease: "easeOut" }}
              />
              {uxFeatures.map((item, index) => (
                <motion.div
                  key={index}
                  variants={childReveal}
                  initial={{ opacity: 0, x: -18 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  whileHover={{ y: -3 }}
                  className="relative rounded-2xl border border-border/70 bg-card/90 p-5 md:ml-10 md:p-6"
                >
                  <div className="absolute left-4 top-6 hidden h-3 w-3 rounded-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.6)] md:block" />
                  <div className="mb-3 flex items-center gap-3">
                    <div className="inline-flex rounded-lg border border-blue-300/30 bg-blue-300/10 p-2">
                      {item.icon}
                    </div>
                    <span className="rounded-full border border-border/70 bg-background/70 px-2 py-0.5 text-xs font-semibold text-muted-foreground">
                      Step {index + 1}
                    </span>
                  </div>
                  <h3 className="text-lg font-semibold">{item.title}</h3>
                  <p className="mt-2 text-sm leading-7 text-muted-foreground">{item.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        id="platform"
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="py-20"
      >
        <div className="container mx-auto px-6">
          <div className="grid gap-6 lg:grid-cols-2">
            <motion.div
              variants={childReveal}
              initial={{ opacity: 0, x: -22 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7 }}
              className="rounded-3xl border border-border/70 bg-card/70 p-6 md:p-8"
            >
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-300/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-500 dark:text-blue-100">
                Platform Highlights
              </p>
              <h2 className="text-3xl font-black leading-tight md:text-5xl">
                Every Critical Job Search Workflow In One Place
              </h2>
              <p className="mt-4 max-w-2xl text-muted-foreground">
                No tool-hopping. Set your context once and move through insights, resume, cover letter, and interview prep in one connected flow.
              </p>

              <div className="mt-8 grid gap-4 md:grid-cols-3">
                {platformHighlights.map((point, idx) => (
                  <motion.div key={idx} whileHover={{ y: -5 }} className="rounded-2xl border border-border/70 bg-card/90 p-4">
                    <div className="mb-3 inline-flex rounded-lg border border-blue-300/30 bg-blue-300/10 p-2">
                      {point.icon}
                    </div>
                    <h3 className="text-base font-semibold text-foreground">{point.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{point.description}</p>
                  </motion.div>
                ))}
              </div>
            </motion.div>

            <motion.div
              variants={childReveal}
              initial={{ opacity: 0, x: 22 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7 }}
              className="rounded-3xl border border-border/70 bg-card/80 p-6 md:p-8"
            >
              <h3 className="mb-1 text-xl font-semibold text-foreground">Quick Start Paths</h3>
              <p className="mb-5 text-sm text-muted-foreground">Jump directly into the workflow you need right now.</p>

              <div className="space-y-3 text-sm text-foreground/90">
                <Link href="/dashboard" className="flex items-center justify-between rounded-xl border border-border/80 bg-background/70 px-4 py-3 transition hover:border-blue-300/40 hover:bg-accent/70">
                  Insights Dashboard
                  <ArrowRight className="h-4 w-4 text-blue-500" />
                </Link>
                <Link href="/resume" className="flex items-center justify-between rounded-xl border border-border/80 bg-background/70 px-4 py-3 transition hover:border-blue-300/40 hover:bg-accent/70">
                  Build Resume
                  <ArrowRight className="h-4 w-4 text-blue-500" />
                </Link>
                <Link href="/ai-cover-letter" className="flex items-center justify-between rounded-xl border border-border/80 bg-background/70 px-4 py-3 transition hover:border-blue-300/40 hover:bg-accent/70">
                  Generate Cover Letter
                  <PenBox className="h-4 w-4 text-blue-500" />
                </Link>
                <Link href="/interview" className="flex items-center justify-between rounded-xl border border-border/80 bg-background/70 px-4 py-3 transition hover:border-blue-300/40 hover:bg-accent/70">
                  Interview Practice
                  <Compass className="h-4 w-4 text-blue-500" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>
      </motion.section>

      <motion.section
        id="workflow"
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="py-20"
      >
        <div className="container mx-auto px-6">
          <div className="rounded-3xl border border-border/70 bg-card/70 p-6 md:p-8">
            <motion.h2 variants={childReveal} className="mb-3 text-center text-3xl font-black md:text-5xl">
              Your 4-Step Growth Loop
            </motion.h2>
            <motion.p variants={childReveal} className="mx-auto mb-12 max-w-2xl text-center text-muted-foreground">
              A clear path from profile setup to interview confidence.
            </motion.p>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
              {howItWorks.map((item, index) => (
                <motion.div
                  key={index}
                  variants={childReveal}
                  whileHover={{ y: -6, scale: 1.01 }}
                  className="relative rounded-2xl border border-border/70 bg-card/90 p-5"
                >
                  <span className="mb-4 inline-flex h-7 w-7 items-center justify-center rounded-full bg-blue-500/20 text-xs font-bold text-blue-500 dark:text-blue-200">
                    {index + 1}
                  </span>
                  <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-400/10 text-blue-500">
                    {item.icon}
                  </div>
                  <h3 className="font-semibold text-foreground">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{item.description}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      <motion.section
        id="stories"
        variants={sectionReveal}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.2 }}
        className="py-20"
      >
        <div className="container mx-auto px-6">
          <div className="rounded-3xl border border-border/70 bg-gradient-to-r from-blue-500/[0.08] via-background/90 to-cyan-500/[0.08] p-6 md:p-8">
            <motion.div variants={childReveal} className="mb-10 text-center">
              <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-300/30 bg-blue-300/10 px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-blue-500 dark:text-blue-100">
                <Sparkles className="h-3.5 w-3.5" />
                Success Spotlight
              </p>
              <h2 className="text-3xl font-black md:text-5xl">Real Progress. Real Hiring Momentum.</h2>
            </motion.div>

            <div className="grid gap-5 md:grid-cols-3">
              {successStories.map((story, index) => (
                <motion.div
                  key={index}
                  variants={childReveal}
                  whileHover={{ y: -6 }}
                  className="rounded-2xl border border-border/70 bg-card/90 p-5"
                >
                  <div className="mb-3 flex items-center justify-between">
                    <p className="font-semibold">{story.name}</p>
                    <span className="rounded-full border border-blue-300/30 bg-blue-300/10 px-2 py-0.5 text-xs font-semibold text-blue-500 dark:text-blue-100">
                      {story.result}
                    </span>
                  </div>
                  <p className="text-sm font-medium text-foreground/90">{story.role}</p>
                  <p className="mt-3 text-sm leading-7 text-muted-foreground">{story.quote}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </motion.section>

      <section id="faq" className="py-20">
        <div className="container mx-auto px-6">
          <div className="rounded-3xl border border-border/70 bg-card/70 p-6 md:p-8">
            <h2 className="mb-3 text-center text-3xl font-black md:text-5xl">App Q&A</h2>
            <p className="mx-auto mb-10 max-w-3xl text-center text-muted-foreground">
              Clear answers about personalization, security, and how to get the highest quality results.
            </p>

            <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-[1.2fr_1fr]">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.65 }}
                className="rounded-2xl border border-border/70 bg-card/90 p-5 md:p-6"
              >
                <Accordion type="single" collapsible defaultValue="faq-0" className="w-full">
                  {faqs.map((item, index) => (
                    <AccordionItem key={index} value={`faq-${index}`} className="border-b border-border/70">
                      <AccordionTrigger className="text-base text-foreground hover:no-underline">
                        {item.question}
                      </AccordionTrigger>
                      <AccordionContent className="text-[15px] leading-7 text-muted-foreground">
                        {item.answer}
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
              </motion.div>

              <motion.div
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.72, delay: 0.08 }}
              >
              <Card className="h-full border-border/70 bg-gradient-to-b from-card to-background">
                <CardContent className="space-y-4 p-6">
                  <h3 className="text-xl font-semibold text-foreground">Need personalized output?</h3>
                  <p className="text-sm leading-7 text-muted-foreground">
                    Start with your dashboard context, then build resume and interview flow tailored to your target role.
                  </p>
                  <div className="space-y-2 text-sm text-foreground/90">
                    <Link href="/dashboard" className="flex items-center justify-between rounded-lg border border-border/80 bg-background/70 px-3 py-2 transition hover:border-blue-300/40">
                      Open Dashboard
                      <ArrowRight className="h-4 w-4 text-blue-500" />
                    </Link>
                    <Link href="/resume" className="flex items-center justify-between rounded-lg border border-border/80 bg-background/70 px-3 py-2 transition hover:border-blue-300/40">
                      Build Resume
                      <ArrowRight className="h-4 w-4 text-blue-500" />
                    </Link>
                    <Link href="/interview" className="flex items-center justify-between rounded-lg border border-border/80 bg-background/70 px-3 py-2 transition hover:border-blue-300/40">
                      Practice Interview
                      <ArrowRight className="h-4 w-4 text-blue-500" />
                    </Link>
                  </div>
                </CardContent>
              </Card>
              </motion.div>
            </div>
          </div>
        </div>
      </section>

      <section id="start" className="py-24 text-center">
        <div className="mx-auto max-w-4xl rounded-3xl border border-border/70 bg-gradient-to-r from-background/95 via-blue-500/[0.08] to-background/95 px-6 py-10">
          <div className="mb-6 flex items-center justify-center gap-1 text-blue-500 dark:text-blue-200">
            <Star className="h-4 w-4 fill-blue-500 text-blue-500 dark:fill-blue-200 dark:text-blue-200" />
            <Star className="h-4 w-4 fill-blue-500 text-blue-500 dark:fill-blue-200 dark:text-blue-200" />
            <Star className="h-4 w-4 fill-blue-500 text-blue-500 dark:fill-blue-200 dark:text-blue-200" />
          </div>

          <h2 className="mb-5 text-4xl font-black md:text-6xl">Ready to Accelerate Your Career?</h2>
          <p className="mx-auto mb-9 max-w-2xl text-muted-foreground">
            Convert your goals into real outcomes with guided AI workflows made for modern job growth.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/dashboard">
              <Button
                size="lg"
                className="group h-12 rounded-xl bg-blue-500 px-8 font-semibold text-slate-950 transition-all duration-300 hover:scale-[1.03] hover:bg-blue-400"
              >
                <span className="relative z-10 flex items-center gap-2">
                  Start Your Journey
                  <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
                </span>
              </Button>
            </Link>
            <Link href="/resume">
              <Button
                size="lg"
                variant="outline"
                className="h-12 rounded-xl border-border/80 bg-background/70 px-8 text-foreground hover:bg-accent/70"
              >
                Build Resume Now
              </Button>
            </Link>
          </div>
        </div>
      </section>
      <LandingChatbot />
    </div>
  );
}

function Stat({ number, suffix, label }) {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ type: "spring", stiffness: 180, damping: 18 }}
      className="rounded-2xl border border-border/70 bg-card/90 px-4 py-6"
    >
      <h3 className="text-4xl font-black text-blue-500 dark:text-blue-300">
        <CountUp end={number} duration={3} />
        {suffix}
      </h3>
      <p className="text-xs uppercase tracking-[0.14em] text-muted-foreground">{label}</p>
    </motion.div>
  );
}
