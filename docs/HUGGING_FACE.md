# Hugging Face evaluation

Reviewed: 1 December 2026. Documentation and public metadata were inspected; no model weights were downloaded or executed.

## Useful solutions

- **Model Hub:** public downloadable assets, model cards, licenses, and immutable revision IDs.
- **Transformers.js:** JavaScript local speech recognition and text generation using ONNX assets. Fits Electron/TypeScript without installing Python or a Rust toolchain.
- **Examples:** the official Electron example is a useful reference. Its tutorial points to the example rather than a complete written guide; our security boundaries remain independently defined.
- **Datasets:** evaluation fixtures, subject to individual license and redistribution review.

Sources: [Transformers.js](https://huggingface.co/docs/transformers.js/en/index), [Electron example](https://huggingface.co/docs/transformers.js/en/tutorials/electron), [Hub security](https://huggingface.co/docs/hub/en/security).

## English transcription candidate

**Xenova/whisper-base.en** provides ONNX weights compatible with Transformers.js. Its model card and API metadata identify Apache-2.0 licensing. It is an English-focused candidate, not an already approved model for this app.

Inspected revisions and asset hashes are in [model-candidates.json](research/model-candidates.json). The selected quantized encoder and merged decoder total approximately 77 MB, excluding tokenizer/configuration files and runtime dependencies. Download size is not a memory or speed estimate.

Before adoption, test timestamp correctness, technical vocabulary, accents, long-recording boundaries, silence, cancellation, and memory use on both Mac architectures. Compare a larger English model if necessary.

Source: [model card](https://huggingface.co/Xenova/whisper-base.en). Timestamp options: [pipeline reference](https://huggingface.co/docs/transformers.js/en/api/pipelines).

## Speaking-note generation candidates

**HuggingFaceTB/SmolLM2-360M-Instruct** is the preferred first benchmark candidate: its publisher's repository supplies ONNX assets and declares Apache-2.0 licensing. The inspected quantized model file is approximately 365 MB, excluding tokenizer/configuration files and runtime overhead. Verify license notices and test source-grounded note quality before adoption; its small size may limit reasoning and factual reliability.

Source: [publisher model card](https://huggingface.co/HuggingFaceTB/SmolLM2-360M-Instruct). Revision and selected hashes are recorded in the model metadata file.

**onnx-community/Qwen2.5-0.5B-Instruct** is a small instruction-model conversion with a Transformers.js example. The inspected quantized ONNX file is approximately 512 MB; actual memory requirements need measurement. A small model does not guarantee accurate, source-grounded speaking notes.

The converted-model metadata inspected did not include a license field. Do not approve redistribution or runtime integration until the complete upstream/conversion license chain is checked. It remains a research candidate only. Larger alternatives need a measured quality benefit to justify their hardware requirements.

Source: [model card](https://huggingface.co/onnx-community/Qwen2.5-0.5B-Instruct).

## Free-use boundary

Hugging Face hosted Inference Providers use paid compute and do not supply a free unlimited production service. This foundation makes no inference requests and needs no Hugging Face token. Downloadable public assets are distinct from hosted execution.

Source: [Inference Providers pricing](https://huggingface.co/docs/inference-providers/en/pricing).

## Adoption requirements

1. Test the stable Transformers.js release and Electron backend; do not copy source-branch examples blindly.
2. Verify model/conversion licenses and preserve notices.
3. Pin approved revisions and verify hashes; do not accept arbitrary model IDs or execute repository code from imported content.
4. Download only after a clear user action, with expected size, progress, cancellation, and failure recovery.
5. Run inference outside the interface/main event loop and measure CPU, memory, time, and accuracy.
6. Require generated references to resolve to known segments; check factual support independently of JSON/schema validity.
7. Test a packaged app on Apple silicon and Intel before claiming compatibility.

Hugging Face supplies useful components, but does not itself solve YouTube source acquisition, note quality, or macOS distribution.
