import OpenAI from "openai";
import type { ChatMessage } from "@/lib/types";
import { getTextFromMessage } from "@/lib/utils";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const AGENT_ID = process.env.OPENAI_AGENT_ID;

if (!AGENT_ID) {
  console.warn(
    "OPENAI_AGENT_ID is not set. Agent Builder integration will not work."
  );
}

/**
 * Creates a stream from OpenAI Agent Builder Responses API that can be merged
 * into createUIMessageStream, matching the format expected by toUIMessageStream.
 */
export async function createAgentResponseStream({
  userMessage,
  conversationHistory,
}: {
  userMessage: string;
  conversationHistory?: ChatMessage[];
}): Promise<ReadableStream> {
  if (!AGENT_ID) {
    throw new Error("OPENAI_AGENT_ID is not configured");
  }

  // Build conversation history for the agent
  // Convert ChatMessage[] to simple text format
  const messages = conversationHistory || [];
  const conversationText = messages
    .map((msg) => {
      const text = getTextFromMessage(msg);
      const role = msg.role === "user" ? "User" : "Assistant";
      return `${role}: ${text}`;
    })
    .join("\n\n");

  // Build the input for the agent
  const input = conversationText
    ? `${conversationText}\n\nUser: ${userMessage}`
    : userMessage;

  // Create a ReadableStream that converts agent responses to UI message format
  return new ReadableStream({
    async start(controller) {
      try {
        // Call the agent with streaming enabled
        // The OpenAI SDK typings expect specific fields; use `as any` to
        // call the responses API with `agent_id` and streaming enabled.
        const responseStream = await (openai.responses.create as any)({
          agent_id: AGENT_ID,
          input,
          stream: true,
        });

        // Stream the agent's response and convert to UI message format
        for await (const chunk of responseStream) {
          // Handle different chunk types from OpenAI Responses API
          let textDelta: string | null = null;
          
          if ("output_text" in chunk && chunk.output_text) {
            textDelta = chunk.output_text;
          } else if ("output" in chunk && typeof chunk.output === "string") {
            textDelta = chunk.output;
          }

          if (textDelta) {
            // Emit text-delta in the format expected by UI message stream
            controller.enqueue({
              type: "text-delta",
              delta: textDelta,
              id: "agent",
            });
          }
        }

        // Signal completion
        controller.enqueue({
          type: "finish",
          finishReason: "stop",
        });

        controller.close();
      } catch (error) {
        console.error("Error calling OpenAI Agent:", error);
        
        // Emit error message
        controller.enqueue({
          type: "text-delta",
          delta: "\n\nSorry, I encountered an error processing your request. Please try again.",
          id: "agent-error",
        });
        
        controller.enqueue({
          type: "finish",
          finishReason: "error",
        });
        
        controller.close();
      }
    },
  });
}

