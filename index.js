import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import axios from "axios";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Manually load .env to avoid dotenv output pollution
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const envPath = path.join(__dirname, ".env");

if (fs.existsSync(envPath)) {
  const envConfig = fs.readFileSync(envPath, "utf-8");
  envConfig.split("\n").forEach((line) => {
    const match = line.match(/^\s*([\w.-]+)\s*=\s*(.*)?\s*$/);
    if (match) {
      const key = match[1];
      let value = match[2] || "";
      // Remove quotes if present
      if (value.startsWith('"') && value.endsWith('"')) {
        value = value.slice(1, -1);
      }
      process.env[key] = value;
    }
  });
}

const API_KEY = process.env.SUPERTEXT_API_KEY;
if (!API_KEY) {
  console.error("Error: SUPERTEXT_API_KEY environment variable is required");
  process.exit(1);
}

const BASE_URL = "https://api.supertext.com/v1";

const authHeader = API_KEY.startsWith("Supertext-Auth-Key")
  ? API_KEY
  : `Supertext-Auth-Key ${API_KEY}`;

const apiClient = axios.create({
  baseURL: BASE_URL,
  headers: {
    "Authorization": authHeader,
    "Content-Type": "application/json",
    "Accept": "application/json",
  },
});

const server = new Server(
  {
    name: "supertext-mcp-server",
    version: "0.1.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "translate_text_ai",
        description: "Translate text using AI. Returns the translated text.",
        inputSchema: {
          type: "object",
          properties: {
            text: {
              type: "string",
              description: "The text to translate",
            },
            source_lang: {
              type: "string",
              description: "Source language code (e.g., 'en', 'de')",
            },
            target_lang: {
              type: "string",
              description: "Target language code (e.g., 'fr', 'it')",
            },
            style: {
              type: "string",
              description: "Translation style (optional)",
            },
            comment: {
              type: "string",
              description: "Comment for the translator (optional)",
            },
          },
          required: ["text", "source_lang", "target_lang"],
        },
      },
      {
        name: "translate_text_fused",
        description: "Translate text using Fused method (AI + Human verification). Returns a translation object with ID.",
        inputSchema: {
          type: "object",
          properties: {
            text: {
              type: "string",
              description: "The text to translate",
            },
            source_lang: {
              type: "string",
              description: "Source language code (e.g., 'en', 'de')",
            },
            target_lang: {
              type: "string",
              description: "Target language code (e.g., 'fr', 'it')",
            },
            style: {
              type: "string",
              description: "Translation style (optional)",
            },
            comment: {
              type: "string",
              description: "Comment for the translator (optional)",
            },
          },
          required: ["text", "source_lang", "target_lang"],
        },
      },
      {
        name: "get_supported_languages",
        description: "Get a list of supported languages and features.",
        inputSchema: {
          type: "object",
          properties: {},
        },
      },
      {
        name: "detect_language",
        description: "Detect the language of the provided text.",
        inputSchema: {
          type: "object",
          properties: {
            text: {
              type: "string",
              description: "The text to analyze",
            },
          },
          required: ["text"],
        },
      },
      {
        name: "get_quote_ai",
        description: "Get a quote for AI translation.",
        inputSchema: {
          type: "object",
          properties: {
            text: {
              type: "string",
              description: "The text to translate",
            },
            source_lang: {
              type: "string",
              description: "Source language code",
            },
            target_lang: {
              type: "string",
              description: "Target language code",
            },
          },
          required: ["text", "source_lang", "target_lang"],
        },
      },
      {
        name: "get_quote_fused",
        description: "Get a quote for Fused translation.",
        inputSchema: {
          type: "object",
          properties: {
            text: {
              type: "string",
              description: "The text to translate",
            },
            source_lang: {
              type: "string",
              description: "Source language code",
            },
            target_lang: {
              type: "string",
              description: "Target language code",
            },
          },
          required: ["text", "source_lang", "target_lang"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "translate_text_ai") {
      const response = await apiClient.post("/translate/ai/text", {
        text: [args.text],
        source_lang: args.source_lang,
        target_lang: args.target_lang,
        style: args.style,
        comment: args.comment,
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } else if (name === "translate_text_fused") {
      const response = await apiClient.post("/translate/fused/text", {
        text: [args.text],
        source_lang: args.source_lang,
        target_lang: args.target_lang,
        style: args.style,
        comment: args.comment,
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } else if (name === "get_supported_languages") {
      const response = await apiClient.get("/features");
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } else if (name === "detect_language") {
      const response = await apiClient.post("/detect-languages/text", {
        text: args.text,
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } else if (name === "get_quote_ai") {
      const response = await apiClient.post("/translate/ai/text/quote", {
        text: [args.text],
        source_lang: args.source_lang,
        target_lang: args.target_lang,
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } else if (name === "get_quote_fused") {
      const response = await apiClient.post("/translate/fused/text/quote", {
        text: [args.text],
        source_lang: args.source_lang,
        target_lang: args.target_lang,
      });
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(response.data, null, 2),
          },
        ],
      };
    } else {
      throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage = error.response
      ? `Supertext API Error: ${error.response.status} - ${JSON.stringify(
        error.response.data
      )}`
      : error.message;
    return {
      content: [
        {
          type: "text",
          text: errorMessage,
        },
      ],
      isError: true,
    };
  }
});

const args = process.argv.slice(2);
if (args.includes("--stdio")) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
} else {
  const app = express();
  const PORT = process.env.PORT || 3000;

  let transport;

  app.get("/sse", async (req, res) => {
    console.log("Received connection");
    transport = new SSEServerTransport("/messages", res);
    await server.connect(transport);

    server.onclose = async () => {
      await server.close();
    };
  });

  app.post("/messages", async (req, res) => {
    // console.log("Received message");
    if (transport) {
      await transport.handlePostMessage(req, res);
    }
  });

  app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
  });
}
