import { useState } from "react";
import { StatusStepper } from "../src/index.js";

const STEPS = [
  { id: "todo", label: "Todo" },
  { id: "progress", label: "In Progress" },
  { id: "review", label: "In Review" },
  { id: "deploy", label: "Awaiting Deploy" },
  { id: "done", label: "Done" },
];

export default function Preview() {
  const [current, setCurrent] = useState("review");
  return (
    <StatusStepper
      steps={STEPS}
      currentId={current}
      confirmBeforeChange
      onChange={setCurrent}
    />
  );
}
