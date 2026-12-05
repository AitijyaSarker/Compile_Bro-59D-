import { useEffect, useMemo, useState } from "react";
import {
  BinarySearchUnsortedError,
  generateAlgorithmTrace,
  getAlgorithmById,
  parseNumberArrayInput,
  parseTargetInput,
  validateBinarySearchArray,
} from "../../algorithms";
import type { AlgorithmId, AlgorithmTrace } from "../../algorithms";
import { AlgorithmSelector } from "./AlgorithmSelector";
import { AlgorithmStats } from "./AlgorithmStats";
import { ArrayVisualizer } from "./ArrayVisualizer";
import { LearningPanel } from "./LearningPanel";
import { VisualizerControls } from "./VisualizerControls";

const INITIAL_ARRAY = [8, 3, 12, 5, -2, 7];
const INITIAL_TARGET = 12;

export function AlgorithmVisualizer() {
  const [selectedId, setSelectedId] = useState<AlgorithmId>("bubble");
  const [arrayInput, setArrayInput] = useState<string>(INITIAL_ARRAY.join(", "));
  const [targetInput, setTargetInput] = useState<string>(String(INITIAL_TARGET));

  const [appliedArray, setAppliedArray] = useState<number[]>(INITIAL_ARRAY);
  const [appliedTarget, setAppliedTarget] = useState<number>(INITIAL_TARGET);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [stepIndex, setStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [speedMs, setSpeedMs] = useState<number>(450);

  const metadata = getAlgorithmById(selectedId)!;
  const isSearching = metadata.category === "searching";

  const { trace, traceError } = useMemo<{
    trace: AlgorithmTrace | null;
    traceError: string | null;
  }>(() => {
    try {
      const generated = generateAlgorithmTrace(
        selectedId,
        appliedArray,
        isSearching ? appliedTarget : undefined
      );
      return { trace: generated, traceError: null };
    } catch (err) {
      if (err instanceof BinarySearchUnsortedError) {
        return { trace: null, traceError: err.message };
      }
      return {
        trace: null,
        traceError: err instanceof Error ? err.message : "Unable to generate algorithm trace.",
      };
    }
  }, [selectedId, appliedArray, appliedTarget, isSearching]);

  const activeError = validationError ?? traceError;
  const totalSteps = trace?.steps.length ?? 0;
  const currentStep =
    trace && totalSteps > 0 ? trace.steps[Math.min(stepIndex, totalSteps - 1)] : null;

  useEffect(() => {
    if (!isPlaying || !trace) return;
    if (stepIndex >= trace.steps.length - 1) {
      setIsPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStepIndex((prev) => Math.min(prev + 1, trace.steps.length - 1));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, speedMs, stepIndex, trace]);

  function handleSelectAlgorithm(id: AlgorithmId) {
    setIsPlaying(false);
    setSelectedId(id);
    setStepIndex(0);
    setValidationError(null);
  }

  function handleApplyInput() {
    setIsPlaying(false);
    const parsedArr = parseNumberArrayInput(arrayInput, { allowEmpty: true });
    if (!parsedArr.ok) {
      setValidationError(parsedArr.error);
      return;
    }

    if (isSearching) {
      const parsedTarget = parseTargetInput(targetInput);
      if (!parsedTarget.ok) {
        setValidationError(parsedTarget.error);
        return;
      }
      if (selectedId === "binary") {
        const sortedCheck = validateBinarySearchArray(parsedArr.value);
        if (!sortedCheck.ok) {
          setValidationError(sortedCheck.error);
          return;
        }
      }
      setAppliedTarget(parsedTarget.value);
    }

    setValidationError(null);
    setAppliedArray(parsedArr.value);
    setStepIndex(0);
  }

  function handleGenerateRandom() {
    setIsPlaying(false);
    setValidationError(null);

    const len = 8;
    const nums = Array.from({ length: len }, () => Math.floor(Math.random() * 55) - 10);
    if (selectedId === "binary") {
      nums.sort((a, b) => a - b);
    }

    setArrayInput(nums.join(", "));
    setAppliedArray(nums);
    if (isSearching && nums.length > 0) {
      const pick = nums[Math.floor(Math.random() * nums.length)];
      setTargetInput(String(pick));
      setAppliedTarget(pick);
    }
    setStepIndex(0);
  }

  function handlePlayPause() {
    if (!trace || totalSteps === 0) return;
    if (!isPlaying && stepIndex >= totalSteps - 1) return;
    setIsPlaying((prev) => !prev);
  }

  function handlePrev() {
    setIsPlaying(false);
    setStepIndex((prev) => Math.max(0, prev - 1));
  }

  function handleNext() {
    if (!trace) return;
    setIsPlaying(false);
    setStepIndex((prev) => Math.min(trace.steps.length - 1, prev + 1));
  }

  function handleReset() {
    setIsPlaying(false);
    setStepIndex(0);
  }

  return (
    <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-[#f0f6fc]">
            Algorithm Visualizer
          </h1>
          <p className="text-xs text-[#8b949e]">
            Step through deterministic sorting and searching executions with live pseudocode sync.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Panel: Algorithm Selection */}
        <div className="lg:col-span-3">
          <AlgorithmSelector selectedId={selectedId} onSelect={handleSelectAlgorithm} />
        </div>

        {/* Center Panel: Visualization + Stats + Controls */}
        <section
          aria-label="Visualization Workspace"
          className="flex flex-col gap-3 lg:col-span-5"
        >
          {currentStep ? (
            <>
              <ArrayVisualizer
                step={currentStep}
                target={isSearching ? appliedTarget : null}
              />
              <AlgorithmStats step={currentStep} totalSteps={totalSteps} />
            </>
          ) : (
            <div className="flex h-64 items-center justify-center rounded-lg border border-[#30363d] bg-[#0d1117] p-6 text-center text-xs text-[#8b949e]">
              Resolve the input validation message below to generate visualization steps.
            </div>
          )}

          <VisualizerControls
            isPlaying={isPlaying}
            stepIndex={stepIndex}
            totalSteps={totalSteps}
            speedMs={speedMs}
            isSearching={isSearching}
            arrayInput={arrayInput}
            targetInput={targetInput}
            validationError={activeError}
            onPlayPause={handlePlayPause}
            onPrev={handlePrev}
            onNext={handleNext}
            onReset={handleReset}
            onSpeedChange={setSpeedMs}
            onArrayInputChange={setArrayInput}
            onTargetInputChange={setTargetInput}
            onApplyInput={handleApplyInput}
            onGenerateRandom={handleGenerateRandom}
          />
        </section>

        {/* Right Panel: Learning & Pseudocode */}
        <div className="lg:col-span-4">
          <LearningPanel
            metadata={metadata}
            activePseudocodeLine={currentStep?.pseudocodeLine ?? null}
          />
        </div>
      </div>
    </main>
  );
}
