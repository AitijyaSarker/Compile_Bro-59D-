import { spawn } from "node:child_process";
import {
  SandboxUnavailableError,
  type SandboxExecutor,
  type SandboxMode,
  type SandboxRunRequest,
  type SandboxRunResult,
  type SandboxStatus,
} from "./types.js";

export interface DockerSandboxOptions {
  mode: SandboxMode;
  dockerImage?: string;
  executionApproved?: boolean;
}

export const DEFAULT_DISABLED_REASON =
  "Code execution is disabled because no verified Docker container sandbox is active on this host.";

export class DisabledSandbox implements SandboxExecutor {
  private readonly reason: string;

  constructor(reason: string = DEFAULT_DISABLED_REASON) {
    this.reason = reason;
  }

  async getStatus(): Promise<SandboxStatus> {
    return {
      mode: "disabled",
      executionEnabled: false,
      reason: this.reason,
    };
  }

  async execute(_request: SandboxRunRequest): Promise<SandboxRunResult> {
    throw new SandboxUnavailableError(this.reason);
  }
}

/**
 * Pluggable Docker sandbox architecture.
 * Container execution remains disabled until:
 *   1. Docker Desktop / daemon is installed and verified via `docker info`.
 *   2. A reviewed sandbox container image is configured (`DOCKER_SANDBOX_IMAGE`).
 *   3. `DOCKER_EXECUTION_APPROVED=true` is explicitly enabled after isolation review.
 * Never falls back to native Windows host execution.
 */
export class DockerSandbox implements SandboxExecutor {
  private readonly dockerImage: string;
  private readonly executionApproved: boolean;

  constructor(options: { dockerImage?: string; executionApproved?: boolean } = {}) {
    this.dockerImage = options.dockerImage || "";
    this.executionApproved = Boolean(options.executionApproved);
  }

  static buildContainerRunArgs(params: {
    image: string;
    workDirMount: string;
    command: string[];
  }): string[] {
    return [
      "run",
      "--rm",
      "-i",
      "--network=none",
      "--read-only",
      "--tmpfs",
      "/tmp:rw,noexec,nosuid,size=64m",
      "--memory=128m",
      "--cpus=0.5",
      "--pids-limit=64",
      "--cap-drop=ALL",
      "--security-opt=no-new-privileges",
      "--user",
      "65534:65534",
      "-v",
      `${params.workDirMount}:/workspace:rw`,
      "-w",
      "/workspace",
      params.image,
      ...params.command,
    ];
  }

  private async isDockerDaemonRunning(): Promise<boolean> {
    return new Promise((resolve) => {
      const child = spawn("docker", ["info", "--format", "{{.ServerVersion}}"], {
        shell: false,
        windowsHide: true,
      });
      const timer = setTimeout(() => {
        try {
          child.kill("SIGKILL");
        } catch {
          /* ignore */
        }
        resolve(false);
      }, 2000);

      child.on("error", () => {
        clearTimeout(timer);
        resolve(false);
      });
      child.on("close", (code) => {
        clearTimeout(timer);
        resolve(code === 0);
      });
    });
  }

  async getStatus(): Promise<SandboxStatus> {
    if (!this.executionApproved) {
      return {
        mode: "disabled",
        executionEnabled: false,
        reason:
          "Docker execution is disabled pending container image and isolation configuration review.",
      };
    }

    if (!this.dockerImage) {
      return {
        mode: "disabled",
        executionEnabled: false,
        reason: "Docker sandbox image (DOCKER_SANDBOX_IMAGE) is not configured.",
      };
    }

    const daemonUp = await this.isDockerDaemonRunning();
    if (!daemonUp) {
      return {
        mode: "disabled",
        executionEnabled: false,
        reason: "Docker daemon is not installed or not running.",
      };
    }

    return {
      mode: "docker",
      executionEnabled: false,
      reason:
        "Docker daemon detected, but container runner invocation is gated until Phase 4 container activation review.",
    };
  }

  async execute(_request: SandboxRunRequest): Promise<SandboxRunResult> {
    const status = await this.getStatus();
    throw new SandboxUnavailableError(status.reason);
  }
}

export function createSandboxExecutor(options: DockerSandboxOptions): SandboxExecutor {
  if (options.mode === "docker") {
    return new DockerSandbox({
      dockerImage: options.dockerImage,
      executionApproved: options.executionApproved,
    });
  }
  return new DisabledSandbox();
}
