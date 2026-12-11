"use client";

import { useEffect, useState } from "react";
import styles from "./actions.module.css";

export type Step = { id: string; label: string };

/**
 * A sticky "1 Your details → 2 Your letter → 3 Check and send" bar, so people on a phone
 * can see how far they have to go (feedback, 11 December 2026). The current step is the
 * last one whose section has scrolled into the top part of the screen.
 */
export function StepIndicator({ steps, label }: { steps: Step[]; label: string }) {
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const update = () => {
      const line = window.innerHeight * 0.55;
      let index = 0;
      steps.forEach((step, i) => {
        const el = document.getElementById(step.id);
        if (el && el.getBoundingClientRect().top < line) index = i;
      });
      setCurrent(index);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [steps]);

  return (
    <nav className={styles.steps} aria-label={label}>
      <ol>
        {steps.map((step, i) => (
          <li key={step.id} data-state={i < current ? "done" : i === current ? "current" : "todo"}>
            <a href={`#${step.id}`} aria-current={i === current ? "step" : undefined}>
              <span className={styles.stepNumber} aria-hidden="true">
                {i + 1}
              </span>
              {step.label}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
