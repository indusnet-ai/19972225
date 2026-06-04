const fs = require('fs');
const path = require('path');
const { streamText, tool } = require('ai');
const { openai } = require('@ai-sdk/openai');

// Load environment variables manually
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf8');
  for (const line of envContent.split('\n')) {
    const parts = line.trim().split('=');
    if (parts.length >= 2 && !line.startsWith('#')) {
      const key = parts[0].trim();
      const val = parts.slice(1).join('=').trim().replace(/^["']|["']$/g, '');
      process.env[key] = val;
    }
  }
}

async function run() {
  console.log("OPENAI_API_KEY is present:", !!process.env.OPENAI_API_KEY);
  
  const result = streamText({
    model: openai("gpt-4o-mini"),
    system: "You are a helpful assistant with a tool 'getWeather'. Always use the tool to answer questions about weather.",
    messages: [
      { role: 'user', content: 'What is the weather in Tokyo?' }
    ],
    maxSteps: 5,
    tools: {
      getWeather: tool({
        description: 'Get weather for a city',
        inputSchema: require('zod').z.object({
          city: require('zod').z.string()
        }),
        execute: async ({ city }) => {
          console.log("\n[Tool executing] getWeather for city:", city);
          return { weather: 'Sunny, 25C' };
        }
      })
    }
  });

  console.log("Reading fullStream:");
  for await (const part of result.fullStream) {
    if (part.type === 'text-delta') {
      process.stdout.write(part.textDelta);
    } else if (part.type === 'tool-call') {
      console.log("\n[Part: tool-call]", part.toolName, part.args);
    } else if (part.type === 'tool-result') {
      console.log("\n[Part: tool-result]", part.toolName, part.result);
    } else {
      console.log(`\n[Part: ${part.type}]`);
    }
  }
  console.log("\nStream finished!");
}

run().catch(console.error);
