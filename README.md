# Unshaded Scene Check

Trim a scene without losing the line that makes it work. This local [Model Context Protocol](https://modelcontextprotocol.io/specification/2025-11-25/server/tools) tool gives your writing agent a word budget, the longest turn and the line numbers of repeated openings. It works offline using Node.js alone.

[Try the browser editor](https://unshaded.ai/dialogue-editor) · [Download the single-file server](https://unshaded.ai/unshaded-scene.mjs) · [Tool schema](scene-tool.json) · [Agent skill](skills/unshaded-scene/SKILL.md)

## Try the piano scene

Run this in the project directory with Node.js 22 or newer.

```sh
node demo.mjs
```

> Nina: I just think that we should talk about why you sold the piano.  
> Jules: It was taking up half of the room.  
> Nina: I just think you could have called me first.  
> Jules: You changed your number.

The scene has **34 words**. Cutting 25% gives a rounded target of **26**. Line 1 has 13 words. Lines 1 and 3 open the same way. Keep the last line and see how much of Nina’s complaint can disappear.

## Connect your agent

Run `node config.mjs` to print a configuration with the paths on your machine. Merge the resulting entry into an MCP client that uses `mcpServers`. It leaves your settings untouched. For other clients, register a standard input/output server with the Node executable as the command and the full path to `unshaded-scene.mjs` as its only argument.

For an Agent Skills client, copy the [unshaded-scene folder](skills/unshaded-scene) into the client’s skills directory. Restart or reload that client. The optional skill guides a check, revision and second check. In Codex invoke it with `$unshaded-scene`.

> Check my selected scene, cut 25% while preserving the final line, then measure the revision and tell me if it fits.

## Tool contract

Call `unshaded_scene_check` with a selected English passage in `scene` and an optional integer `cut` from 0 to 75. The default is 25. Pass 0 to measure a draft without setting a shorter target. The tool returns JSON in a text content block.

| Result | Meaning |
| --- | --- |
| words, targetWords, trimWords | Original word count, rounded target and number to cut |
| dialogueLines | Number of lines with a recognized speaker label |
| longestLine, longestWords | First longest line and its word count |
| repeatedOpeningLines | Groups of lines that start with the same three words, ignoring case |
| brief | A plain-language suggestion for the editing pass |

Use one turn per line with a short speaker label like “Nina:” followed by words. Stage directions count. Blank lines count toward line numbers. Each excerpt has a 12,000 UTF-16 code-unit limit. The heuristic can mistake a short heading for a speaker. Intentional repetitions can serve the scene.

## Privacy and tests

The checker counts locally and returns measurements without quoting the draft. It makes no network calls and stores no drafts. Your AI client may separately process or retain the text. For sensitive work, review that client’s settings or use the browser editor directly.

Run `node --test scene.test.mjs`. Tests exercise the real stdio process, sample, schema, invalid requests and blank-line numbering. No model, dependency installation or API key is required.
