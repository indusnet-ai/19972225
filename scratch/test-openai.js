const { generateText } = require("ai");
const { openai } = require("@ai-sdk/openai");
require("dotenv").config();

async function test() {
  try {
    console.log("Sending chat completion request via AI SDK...");
    const response = await generateText({
      model: openai("gpt-4o-mini"),
      prompt: "Hello, say test",
    });
    console.log("Success! Response:", response.text);
  } catch (err) {
    console.error("OpenAI/AI SDK Error:", err.message);
  }
}

test();
