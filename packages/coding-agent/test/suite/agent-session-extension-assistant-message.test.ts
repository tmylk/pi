import { afterEach, describe, expect, it } from "vitest";
import type { ExtensionAPI } from "../../src/index.ts";
import { createHarness, getAssistantTexts, type Harness } from "./harness.ts";

describe("extension assistant messages", () => {
	let harness: Harness | undefined;

	afterEach(() => {
		harness?.cleanup();
		harness = undefined;
	});

	it("appends an assistant message to agent state, persistence, and session events", async () => {
		let extensionApi: ExtensionAPI | undefined;
		harness = await createHarness({
			extensionFactories: [
				(pi) => {
					extensionApi = pi;
				},
			],
		});

		if (!extensionApi) {
			throw new Error("extension API was not initialized");
		}

		const message = await extensionApi.appendAssistantMessage({
			content: [{ type: "text", text: "Voice response" }],
			api: "openai-responses",
			provider: "openai",
			model: "gpt-realtime",
			usage: {
				input: 0,
				output: 0,
				cacheRead: 0,
				cacheWrite: 0,
				totalTokens: 0,
				cost: {
					input: 0,
					output: 0,
					cacheRead: 0,
					cacheWrite: 0,
					total: 0,
				},
			},
			stopReason: "stop",
		});

		expect(message.role).toBe("assistant");
		expect(getAssistantTexts(harness)).toEqual(["Voice response"]);

		const persistedMessages = harness.sessionManager
			.getEntries()
			.filter((entry) => entry.type === "message")
			.map((entry) => entry.message);
		expect(persistedMessages).toContainEqual(message);

		expect(harness.eventsOfType("message_start").map((event) => event.message)).toContainEqual(message);
		expect(harness.eventsOfType("message_end").map((event) => event.message)).toContainEqual(message);
	});
});
