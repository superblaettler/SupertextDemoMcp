import axios from "axios";
import dotenv from "dotenv";

dotenv.config();

const API_KEY = process.env.SUPERTEXT_API_KEY;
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

async function testApi() {
    try {
        console.log("Testing get_supported_languages...");
        const features = await apiClient.get("/features");
        // console.log("Success! Supported languages:", JSON.stringify(features.data, null, 2));

        console.log("\nTesting detect_language...");
        const detection = await apiClient.post("/detect-languages/text", {
            text: "Das ist ein Test.",
        });
        console.log("Success! Detected:", detection.data);

        console.log("\nTesting get_quote_ai...");
        const quote = await apiClient.post("/translate/ai/text/quote", {
            text: ["Hello world"],
            source_lang: "en",
            target_lang: "de-CH",
        });
        console.log("Success! Quote:", quote.data);

        console.log("\nTesting translate_text_ai...");
        const translation = await apiClient.post("/translate/ai/text", {
            text: ["Hello world"],
            source_lang: "en",
            target_lang: "de-CH",
        });
        console.log("Success! Translation:", translation.data);

    } catch (error) {
        console.error("API Error:", error.response ? error.response.data : error.message);
    }
}

testApi();
