export function getResponseChunksByPrompt(prompt: unknown, reasoning = false) {
  const promptStr = JSON.stringify(prompt).toLowerCase();

  if (reasoning) {
    return [
      { id: "1", type: "text-start" },
      { id: "1", type: "reasoning", delta: "Let me think... " },
      { id: "1", type: "text-delta", delta: "This is a reasoned response" },
      { id: "1", type: "text-end" },
    ];
  }

  if (promptStr.includes("weather") || promptStr.includes("temperature")) {
    return [
      { id: "1", type: "text-start" },
      { id: "1", type: "text-delta", delta: "The weather is sunny." },
      { id: "1", type: "text-end" },
    ];
  }

  return [
    { id: "1", type: "text-start" },
    { id: "1", type: "text-delta", delta: "Hello from tests." },
    { id: "1", type: "text-end" },
  ];
}
