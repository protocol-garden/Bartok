import { gateway } from "@ai-sdk/gateway";
import { createOpenAI } from "@ai-sdk/openai";
import {
  customProvider,
  extractReasoningMiddleware,
  wrapLanguageModel,
} from "ai";
import type { LanguageModel } from "ai";
import { isTestEnvironment } from "../constants";

const THINKING_SUFFIX_REGEX = /-thinking$/;
const OPENAI_PREFIX = "openai/";

const openai = createOpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

export const myProvider = isTestEnvironment
  ? (() => {
      const {
        artifactModel,
        chatModel,
        reasoningModel,
        titleModel,
      } = require("./models.mock");
      return customProvider({
        languageModels: {
          "chat-model": chatModel,
          "chat-model-reasoning": reasoningModel,
          "title-model": titleModel,
          "artifact-model": artifactModel,
        },
      });
    })()
  : null;

export function getLanguageModel(modelId: string): LanguageModel {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel(modelId) as unknown as LanguageModel;
  }

  if (modelId.startsWith(OPENAI_PREFIX)) {
    const openaiModelId = modelId.slice(OPENAI_PREFIX.length);
    return openai.languageModel(openaiModelId) as unknown as LanguageModel;
  }

  const isReasoningModel =
    modelId.includes("reasoning") || modelId.endsWith("-thinking");

  if (isReasoningModel) {
    const gatewayModelId = modelId.replace(THINKING_SUFFIX_REGEX, "");

    return wrapLanguageModel({
      model: gateway.languageModel(gatewayModelId),
      middleware: extractReasoningMiddleware({ tagName: "thinking" }),
    }) as unknown as LanguageModel;
  }

  return gateway.languageModel(modelId) as unknown as LanguageModel;
}

export function getTitleModel(): LanguageModel {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel("title-model") as unknown as LanguageModel;
  }
  return openai.languageModel("gpt-4.1-mini") as unknown as LanguageModel;
}

export function getArtifactModel(): LanguageModel {
  if (isTestEnvironment && myProvider) {
    return myProvider.languageModel("artifact-model") as unknown as LanguageModel;
  }
  return openai.languageModel("gpt-4.1-mini") as unknown as LanguageModel;
}
