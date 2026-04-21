import { Inngest } from "inngest";

// Create a client to send and receive events.
// If `INNGEST_API_KEY` is set, the client will use it to integrate with
// Inngest Cloud. Otherwise the client runs in local/dev mode.
const config = {
	id: "CareerCoach",
	name: "Career Coach",
};

if (process.env.INNGEST_API_KEY) {
	config.apiKey = process.env.INNGEST_API_KEY;
}

export const inngest = new Inngest(config);