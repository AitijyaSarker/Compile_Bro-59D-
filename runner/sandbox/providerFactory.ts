import {
  DEFAULT_DISABLED_REASON,
  DisabledSandbox,
  DockerSandbox,
} from "./dockerSandbox.js";
import { Judge0Sandbox } from "./judge0Sandbox.js";
import type {
  ExecutionProviderType,
  SandboxExecutor,
  SandboxRunRequest,
  SandboxRunResult,
  SandboxStatus,
} from "./types.js";

export interface ProviderFactoryOptions {
  provider: ExecutionProviderType;
  judge0ApiUrl: string;
  judge0ApiKey: string;
  judge0RapidApiHost?: string;
  executionTimeoutMs?: number;
  dockerImage?: string;
  dockerExecutionApproved?: boolean;
  fetchImpl?: typeof fetch;
}

class AutoSandbox implements SandboxExecutor {
  private readonly judge0: Judge0Sandbox;
  private readonly docker: DockerSandbox;

  constructor(judge0: Judge0Sandbox, docker: DockerSandbox) {
    this.judge0 = judge0;
    this.docker = docker;
  }

  private async resolveActive(): Promise<{ executor: SandboxExecutor; status: SandboxStatus }> {
    const jStatus = await this.judge0.getStatus();
    if (jStatus.executionEnabled) {
      return { executor: this.judge0, status: jStatus };
    }
    const dStatus = await this.docker.getStatus();
    if (dStatus.executionEnabled) {
      return { executor: this.docker, status: dStatus };
    }
    return {
      executor: this.judge0,
      status: {
        mode: "disabled",
        provider: "disabled",
        enabled: false,
        executionEnabled: false,
        reason:
          "Execution disabled: configure JUDGE0_API_KEY & JUDGE0_API_URL in server/.env, or start a verified Docker sandbox.",
      },
    };
  }

  async getStatus(): Promise<SandboxStatus> {
    const { status } = await this.resolveActive();
    return status;
  }

  async execute(request: SandboxRunRequest): Promise<SandboxRunResult> {
    const { executor } = await this.resolveActive();
    return executor.execute(request);
  }
}

export function createExecutionProvider(options: ProviderFactoryOptions): SandboxExecutor {
  const judge0 = new Judge0Sandbox({
    apiUrl: options.judge0ApiUrl,
    apiKey: options.judge0ApiKey,
    rapidApiHost: options.judge0RapidApiHost,
    timeoutMs: options.executionTimeoutMs,
    fetchImpl: options.fetchImpl,
  });

  const docker = new DockerSandbox({
    dockerImage: options.dockerImage,
    executionApproved: options.dockerExecutionApproved,
  });

  switch (options.provider) {
    case "judge0-api":
      return judge0;
    case "docker":
      return docker;
    case "auto":
      return new AutoSandbox(judge0, docker);
    case "disabled":
    default:
      return new DisabledSandbox(DEFAULT_DISABLED_REASON);
  }
}
