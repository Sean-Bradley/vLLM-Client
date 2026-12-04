# SBCODE Chat Client

## Ways to Use the Client

- **Install the Windows Desktop App:** [GitHub Releases](https://github.com/Sean-Bradley/SBCODE-Chat-Client/releases)
- **Hosted website:** [chat.sbcode.net](https://chat.sbcode.net)
- **Run locally from source:** clone the repository, serve the folder with a local static HTTP server, e.g., `npx serve`, and open `http://localhost:3000 `.

## Install the Windows Desktop App

Download the Windows ZIP from [GitHub Releases](https://github.com/Sean-Bradley/SBCODE-Chat-Client/releases). Extract the ZIP, then run the included `SBCODE Chat Client Setup` installer and follow its prompts. The installer creates a Start menu entry and can create a desktop shortcut.

The desktop app bundles the client, its libraries, and the local document-embedding model. You do not need to install Node.js, clone the repository, or run a web server. You will still need a configured, reachable OpenAI-compatible chat endpoint; see [Configure Settings](#configure-settings).

Windows or your browser may show a security warning for a downloaded app. Distributing the installer inside a ZIP does not guarantee that warnings will go away: Windows may still show a SmartScreen warning when you run the extracted installer. The current installer is unsigned. Only run it if you trust the source; code signing can help establish publisher identity and reduce warnings.

On first use, choose separately whether to save endpoint settings, conversation history, and RAG model/runtime files on your device. All three options are off by default; without opting in, settings and chats are available only until you close the app, and RAG files are fetched again the next time they are needed. These choices are separate from those saved by the hosted website. If you opt in to saving endpoint settings, API keys are stored in the app's local storage and are not encrypted by the app. The cached RAG files are public model/runtime files, not your documents or chat content. Requests go directly from the app to your configured endpoint; Electron does not bypass CORS restrictions, so the endpoint must allow requests from the desktop app's `app://bundle` origin.

## For Developers: Build the Windows Installer

The desktop app packages the same `index.html`, `libs`, and `models` files used by the website. To run it during development, install [Node.js](https://nodejs.org/), then run these commands from the project folder:

```bash
npm install
npm start
```

To build the Windows x64 installer and its ZIP archive, run on Windows:

```bash
npm run dist:win
```

Both files are created in `dist/`: the `SBCODE Chat Client Setup` executable and a ZIP containing that installer. Upload the ZIP to a GitHub Release for users to download. To build a portable Windows executable instead, run `npm run dist:win:portable`.

The Windows app and installer icons are generated from `docs/sbcodelogo.jpg` during each Windows build.

The website can continue to be uploaded and served independently; building the desktop app does not change the web version.

## Video Tutorial

[![Build Your Own AI Assistant with RunPod & vLLM](docs/ai-chat-thumb2.jpg)](https://youtu.be/NtcheEus-Fc)
[https://youtu.be/NtcheEus-Fc](https://youtu.be/NtcheEus-Fc)

## Configure Settings

1. Register at [Runpod](https://get.runpod.io/q0btky2wuu29) _(New users earn a small bonus credit ($5 typical, up to $500 possible) after depositing $10.)_

2. Go to **Serverless** tab and choose **vLLM** by **runpod-workers**.

3. Press **Deploy v#.##.#**

4. Enter a huggingface model.

   Some examples
   - Qwen/Qwen2.5-3B-Instruct
   - Qwen/Qwen2.5-7B-Instruct
   - Qwen/Qwen2.5-Coder-32B-Instruct
   - Qwen/Qwen3.8-27B
   - OBLITERATUS/Qwen3.8-27B-OBLITERATED

5. Use **Endpoint** deployment type, accept the default **GPU Configuration** and press **Create Endpoint** (Usage is billed per millisecond, but only when workers are in `running` state)

6. After it is created, we want to get the vLLM Endpoint URL, but we will use the **OpenAI-compatible** API base URL `/openai/v1` instead.
   1. Open up the **Requests** tab for your serverless vLLM endpoint and copy the `run` url.

      E.g.,

      `https://api.runpod.ai/v2/YOUR_ENDPOINT_ID/run`

   2. remove the `/run` or `/runsync` suffix and replace it with `/openai/v1`

      E.g.,

      `https://api.runpod.ai/v2/YOUR_ENDPOINT_ID/openai/v1`

   3. Paste the new URL into the SBCODE Chat Client `Settings/OpenAI-compatible API base URL` text field. The client adds `/chat/completions` for chat and `/models` for model discovery.

   For other OpenAI-compatible servers, enter a base URL ending in `/v1` (for example, LM Studio commonly uses `http://localhost:1234/v1`). The API key can be left blank unless the server requires one. Browser CORS and HTTPS-to-HTTP mixed-content restrictions still apply; this client cannot bypass them.

7. Go to the **Overview** tab in [Runpod](https://get.runpod.io/q0btky2wuu29) for your serverless endpoint, and generate a new API key.

   E.g.,

   `rpa_ABCDEFGHIJKLMNOPQRSTUVWXYZ12345678901234567890`

   Paste your API key into the SBCODE Chat Client `Settings/Bearer API Key` text field.

8. Example Settings

   ![Settings](./docs/settings.png)

   > Note: On first use, the privacy dialog lets you choose whether to save endpoint settings (including API keys and optional system prompts), conversation history, and public RAG model/runtime files on this device. All are off by default. Saved API keys are stored in browser/app local storage and are not encrypted by this app. The RAG cache contains model/runtime files, not your documents or chat content; it can be cleared from Privacy & Data. Settings and conversations are not saved on the https://chat.sbcode.net servers.

9. Now you can start chatting.

   An example prompt can be, `write a short story about a robot`.

   Expect to wait ~2-5 minutes for a first response, depending on the size of the AI model you selected.

   > Note: The first time you chat with your Runpod vLLM endpoint, it detects the available model names and saves the configuration in `Settings/Saved Configurations`. If the endpoint returns multiple models, choose one from that configuration's dropdown; the first returned model is selected by default.

   Each assistant response also shows the model used beneath the `ASSISTANT` label. This model name is saved with the conversation and shown when you revisit it.

## Document Attachments

Use the **+** button beside the chat input to select multiple PDF, DOCX, TXT, or CSV files (up to 5 files, 10 MB each). Text is extracted, split into overlapping passages, and indexed locally. Ask a question after each attachment shows **Ready for search**; the client embeds the question locally and sends only the five highest-ranked passages to your configured model.

The first attachment loads the `Xenova/all-MiniLM-L6-v2` embedding model. If you opt in to keeping RAG files cached, the model and ONNX runtime files are stored in browser Cache Storage for future visits; otherwise they are fetched again when needed, while the loaded model remains in memory for the current session. Clear the cached RAG files from **Settings → Privacy & Data**. Document text and embeddings stay in memory on your device. Only retrieved passages are included with their user messages in conversation history and sent to the configured endpoint. Conversation history, including those passages, is saved for later only if you opt in to saving conversation history. Source files and their full extracted text are not saved. After reloading, reattach files to retrieve new passages; saved passages remain available for retries and follow-up history only when conversation history is enabled.

## Improving Runpod Serverless response times.

When we setup this serverless endpoint, the default worker timeout (before it goes back to idle) is 5 seconds. If we don't write our next prompt within that 5 second countdown, our worker will go back into `idle` state and it will take ~2-5 minutes to wake it up again while it reloads the model into the GPU.

We can speed this process up several ways.

### Option 1

We could increase the `Idle timeout` option to maybe 300 seconds. This is 5 minutes. So, writing another prompt with that 5 minute window means that your worker will answer your chat request almost instantly.

Note that while your worker(s) is in the `running` state, you are paying for it.

This option is a good compromise when you are only planning to use your serverless endpoint for a few times in a row, maybe several occasions a day. When the endpoint goes back into its `idle` state, it won't cost you any money.

### Option 2

This option is more expensive, since you will keep your worker(s) in the running state permanently.

Set Active Workers from `0` to `1`. If you find your endpoint is under heavier load, then you can increase the `Active Workers` value even higher. Be aware that this will cost even more since you are now permanently using even more GPU resources to store your model.

You also have the option to increase the `Max workers` and `GPU count`, but expect the costs to be higher when all workers and GPUs are being utilized.
