#!/usr/bin/env node
const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const {
    CallToolRequestSchema,
    ListToolsRequestSchema,
} = require("@modelcontextprotocol/sdk/types.js");
const { Octokit } = require("@octokit/rest");

const octokit = new Octokit({
    auth: process.env.GITHUB_TOKEN
});

const server = new Server(
    {
        name: "gh-auto-release-v2",
        version: "2.0.0",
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
                name: "smart_release",
                description: "Smart Release: Auto-filters large files/secrets, uses standard flow. Dispatches 'smart-release.yml'.",
                inputSchema: {
                    type: "object",
                    properties: {
                        repo: {
                            type: "string",
                            description: "Target repository (owner/repo)"
                        },
                        tag: {
                            type: "string",
                            description: "Release tag (e.g. v1.1)"
                        },
                        files: {
                            type: "string",
                            description: "Files to release (default: auto)",
                            default: "auto"
                        },
                        dry_run: {
                            type: "boolean",
                            description: "Simulate without actual release",
                            default: false
                        }
                    },
                    required: ["repo", "tag"]
                },
            },
        ],
    };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (request.params.name === "smart_release") {
        const { repo, tag, files, dry_run } = request.params.arguments;

        if (!repo) return { isError: true, content: [{ type: "text", text: "Repo required" }] };
        const [owner, repoName] = repo.split("/");

        try {
            if (dry_run) {
                return {
                    content: [{ type: "text", text: `[Dry Run] Would dispatch smart-release to ${repo} for tag ${tag}` }],
                };
            }

            const inputs = {
                tag,
                files: files === 'auto' ? '' : files, // If 'auto', leave empty to let workflow defaults/logic handle or pass explicit
                // The workflow uses ${{ inputs.files || 'BeatFlowLab.app internal/' }}
                // So passing empty string might trigger default.
            };
            // actually if files is "auto", we might want to NOT pass it?
            // createWorkflowDispatch inputs values must be strings.
            // If we pass empty string, the workflow evaluates `inputs.files` as "" (falsy) -> uses default.

            console.error(`Dispatching to ${repo} with inputs:`, inputs);

            await octokit.rest.actions.createWorkflowDispatch({
                owner,
                repo: repoName,
                workflow_id: "smart-release.yml",
                ref: "main",
                inputs
            });

            return {
                content: [{ type: "text", text: `✅ Triggered Smart Release v2.0 for ${repo} @ ${tag}` }],
            };
        } catch (error) {
            return {
                isError: true,
                content: [{ type: "text", text: `Error: ${error.message}` }],
            };
        }
    }
    throw new Error("Unknown tool");
});

async function run() {
    const transport = new StdioServerTransport();
    await server.connect(transport);
}

run().catch((err) => {
    console.error(err);
    process.exit(1);
});
